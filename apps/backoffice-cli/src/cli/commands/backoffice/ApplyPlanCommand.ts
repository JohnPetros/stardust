import { AdminPasswordDeniedError } from '@stardust/core/auth/errors'
import { Password } from '@stardust/core/auth/structures'
import { PlanAlreadyAppliedError } from '@stardust/core/backoffice/errors'
import type {
  BackofficeService,
  PlanCredentials,
} from '@stardust/core/backoffice/interfaces'
import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import type {
  Command,
  Terminal,
  TerminalEnvironment,
} from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'
import { Email, Id } from '@stardust/core/global/structures'

import { PLAN_CHECK_ATTEMPTS, PLAN_CHECK_INTERVAL_IN_MILLISECONDS } from '@/constants'
import { CliError } from '@/errors'
import {
  isUuid,
  PrivateRecords,
  type CopiesStorage,
  type PlansStorage,
  type SessionsStorage,
} from '@/storage'
import { describeRename, quoteContent, toVisibleText } from '@/terminal'
import type { StoredCopy, StoredPlan } from '@/types'

type Input = {
  planId: string
}

/** The copy saved for this attempt, and the one that an earlier attempt had left. */
type Attempt = {
  copy: StoredCopy
  copyPath: string
  previousCopy: StoredCopy | null
}

type Outcome =
  | { kind: 'applied'; appliedAt: string }
  | { kind: 'refused'; response: RestResponse<unknown> }
  | { kind: 'unconfirmed' }

const NO_REQUEST = 'O pedido de aplicação não foi feito e nada foi alterado.'

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

export class ApplyPlanCommand implements Command<Input> {
  constructor(
    private readonly service: BackofficeService,
    private readonly sessionsStorage: SessionsStorage,
    private readonly plansStorage: PlansStorage,
    private readonly copiesStorage: CopiesStorage,
  ) {}

  async handle(terminal: Terminal<Input>): Promise<void> {
    const environment = terminal.getEnvironment()
    const plan = await this.findPlan(terminal.getInput().planId, environment)
    const credentials = await this.requestCredentials(terminal, plan)
    // The previous state is saved before the request, or there is no request.
    const attempt = await this.saveCopy(plan).catch((error) =>
      CliError.rethrow(error, NO_REQUEST),
    )
    const outcome = await this.sendApplication(plan, credentials)

    if (outcome.kind === 'refused') {
      // "Already applied" refuses this request, but the plan did change the star.
      if (outcome.response.errorMessage === new PlanAlreadyAppliedError().message) {
        await this.keepCopy(terminal, plan, attempt)
      } else {
        await this.discardCopy(terminal, attempt)
      }
      throw this.createRefusal(plan, outcome.response, credentials)
    }
    if (outcome.kind === 'unconfirmed') await this.reportUnconfirmed(plan, attempt)
    else await this.reportApplication(terminal, plan, attempt, outcome.appliedAt)
  }

  private async findPlan(
    planId: string,
    environment: TerminalEnvironment,
  ): Promise<StoredPlan> {
    if (!isUuid(planId)) {
      throw new CliError('REFUSED', 'O ID do plano é inválido. Nada foi alterado.')
    }

    const plan = PrivateRecords.require(
      await this.plansStorage.find(planId),
      environment,
      'plano',
    )
    if (plan.status === 'applied') {
      throw new CliError(
        'REFUSED',
        `Este plano já foi aplicado em ${environment}. Nenhum pedido foi feito e nada foi alterado.`,
      )
    }

    return plan
  }

  private async requestCredentials(
    terminal: Terminal<Input>,
    plan: StoredPlan,
  ): Promise<PlanCredentials | undefined> {
    const summary = [
      `Alteração a aplicar em ${plan.environment}:`,
      ...describeRename(plan.operation),
    ]
    if (!plan.isPasswordRequired) {
      terminal.printNotice(summary.join('\n'))
      return undefined
    }

    const session = await this.sessionsStorage.find(plan.environment)
    if (!session) throw CliError.loginRequired(plan.environment)

    terminal.printNotice([...summary, `Conta: ${quoteContent(session.email)}`].join('\n'))
    const password = await terminal.askSecret('Senha: ')

    try {
      return { email: Email.create(session.email), password: Password.create(password) }
    } catch {
      throw new CliError('REFUSED', `A senha tem pelo menos 6 caracteres. ${NO_REQUEST}`)
    }
  }

  private async saveCopy(plan: StoredPlan): Promise<Attempt> {
    const previousCopy = await this.copiesStorage.find(plan.id)
    const copy: StoredCopy = {
      id: plan.id,
      environment: plan.environment,
      starId: plan.operation.starId,
      label: plan.operation.current,
      status: 'unconfirmed',
      createdAt: new Date().toISOString(),
    }
    const copyPath = await this.copiesStorage.save(copy)

    return { copy, copyPath, previousCopy }
  }

  private async sendApplication(
    plan: StoredPlan,
    credentials?: PlanCredentials,
  ): Promise<Outcome> {
    const planId = Id.create(plan.id)
    // No response leaves the outcome open: the request may have reached the Server.
    const response = await this.service
      .applyPlan(planId, plan.operation, credentials)
      .catch(() => null)

    if (response?.isSuccessful) {
      return { kind: 'applied', appliedAt: response.body.appliedAt }
    }
    if (response && response.statusCode < HTTP_STATUS_CODE.serverError) {
      return { kind: 'refused', response }
    }

    const appliedAt = await this.findApplication(planId)

    return appliedAt ? { kind: 'applied', appliedAt } : { kind: 'unconfirmed' }
  }

  /** Asks the Server whether the plan was applied; "no" is not final. */
  private async findApplication(planId: Id): Promise<string | null> {
    for (let attempt = 1; attempt <= PLAN_CHECK_ATTEMPTS; attempt += 1) {
      if (attempt > 1) await wait(PLAN_CHECK_INTERVAL_IN_MILLISECONDS)

      const appliedAt = await this.fetchAppliedAt(planId)
      if (appliedAt) return appliedAt
    }

    return null
  }

  private async fetchAppliedAt(planId: Id): Promise<string | null> {
    const response = await this.service.fetchPlan(planId).catch(() => null)

    return response?.isSuccessful && response.body.isApplied
      ? response.body.appliedAt
      : null
  }

  /** The copy is the way back from an applied plan, so none is removed here. */
  private async keepCopy(
    terminal: Terminal<Input>,
    plan: StoredPlan,
    { copy, copyPath, previousCopy }: Attempt,
  ): Promise<void> {
    const appliedAt = await this.fetchAppliedAt(Id.create(plan.id))

    try {
      if (appliedAt) await this.markApplied(plan, previousCopy ?? copy, appliedAt)
      else if (previousCopy) await this.copiesStorage.save(previousCopy)
    } catch {
      terminal.printNotice(
        `Não foi possível atualizar os arquivos locais. A cópia está em ${copyPath}.`,
      )
    }
  }

  private async markApplied(
    plan: StoredPlan,
    copy: StoredCopy,
    appliedAt: string,
  ): Promise<void> {
    await this.copiesStorage.save({ ...copy, status: 'saved' })
    await this.plansStorage.save({ ...plan, status: 'applied', appliedAt })
  }

  private async discardCopy(
    terminal: Terminal<Input>,
    { copy, copyPath, previousCopy }: Attempt,
  ): Promise<void> {
    try {
      // A copy of an earlier attempt, whose outcome is unknown, is not lost.
      if (previousCopy) await this.copiesStorage.save(previousCopy)
      else await this.copiesStorage.remove(copy)
    } catch {
      terminal.printNotice(`Não foi possível descartar a cópia em ${copyPath}.`)
    }
  }

  private createRefusal(
    plan: StoredPlan,
    response: RestResponse<unknown>,
    credentials?: PlanCredentials,
  ): CliError {
    const consequence = `Este pedido não alterou nada em ${plan.environment}.`
    const isUnexpectedPasswordDemand =
      !credentials &&
      response.statusCode === HTTP_STATUS_CODE.forbidden &&
      response.errorMessage === new AdminPasswordDeniedError().message

    if (isUnexpectedPasswordDemand) {
      return new CliError(
        'REFUSED',
        `O Server exige a senha, e este plano não a previa. ${consequence} Prepare um novo plano.`,
      )
    }

    return CliError.fromResponse(response, plan.environment).withConsequence(consequence)
  }

  private async reportUnconfirmed(
    plan: StoredPlan,
    { copyPath }: Attempt,
  ): Promise<never> {
    // If the plan file cannot be updated, the plan stays as it was, and can be applied.
    await this.plansStorage.save({ ...plan, status: 'unknown' }).catch(() => undefined)

    throw new CliError(
      'UNCONFIRMED',
      `Resultado não confirmado em ${plan.environment}: a estrela pode ou não ter sido alterada. O plano e a cópia foram mantidos (cópia: ${copyPath}). Confira com "stardust stars list --env ${plan.environment}" e, se nada mudou, repita "stardust plans apply ${plan.id} --env ${plan.environment}": o plano só é aplicado uma vez.`,
    )
  }

  private async reportApplication(
    terminal: Terminal<Input>,
    plan: StoredPlan,
    { copy, copyPath }: Attempt,
    appliedAt: string,
  ): Promise<void> {
    const { environment, operation } = plan
    try {
      await this.markApplied(plan, copy, appliedAt)
    } catch {
      terminal.printNotice(
        `A alteração foi feita em ${environment}, mas os arquivos locais não foram atualizados. A cópia do estado anterior está em ${copyPath}.`,
      )
    }

    terminal.printResult(
      [
        `Ambiente: ${environment}`,
        `Plano ${plan.id} aplicado.`,
        ...describeRename(operation),
        `Aplicado em: ${toVisibleText(appliedAt)}`,
        `Cópia do estado anterior: ${copyPath}`,
        'Para desfazer:',
        `  stardust copies restore ${copy.id} --env ${environment}`,
      ].join('\n'),
      {
        environment,
        planId: plan.id,
        status: 'applied',
        operation,
        appliedAt,
        copyPath,
      },
    )
  }
}
