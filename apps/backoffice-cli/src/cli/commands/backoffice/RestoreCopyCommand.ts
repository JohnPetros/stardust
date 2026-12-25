import type { BackofficeService } from '@stardust/core/backoffice/interfaces'
import type { Command, Terminal } from '@stardust/core/global/interfaces'
import { Id } from '@stardust/core/global/structures'

import { CliError } from '@/errors'
import { isUuid, PlansStorage, PrivateRecords, type CopiesStorage } from '@/storage'
import { describePlan } from '@/terminal'

type Input = {
  copyId: string
}

const NO_PLAN = 'Nenhum plano foi criado e nada foi alterado.'

export class RestoreCopyCommand implements Command<Input> {
  constructor(
    private readonly service: BackofficeService,
    private readonly plansStorage: PlansStorage,
    private readonly copiesStorage: CopiesStorage,
  ) {}

  async handle(terminal: Terminal<Input>): Promise<void> {
    const environment = terminal.getEnvironment()
    const { copyId } = terminal.getInput()
    if (!isUuid(copyId)) {
      throw new CliError('REFUSED', `O ID da cópia é inválido. ${NO_PLAN}`)
    }

    const copy = PrivateRecords.require(
      await this.copiesStorage.find(copyId),
      environment,
      'cópia',
    )
    // The copy has the ID of its plan; the Server takes the label from its own record.
    const response = await this.service
      .previewStarRestore(Id.create(copy.starId), Id.create(copy.id))
      .catch((error) => CliError.rethrow(error, NO_PLAN))
    if (response.isFailure) {
      throw CliError.fromResponse(response, environment).withConsequence(NO_PLAN)
    }

    const plan = PlansStorage.createPlan(environment, response.body)
    const planPath = await this.plansStorage
      .save(plan)
      .catch((error) => CliError.rethrow(error, NO_PLAN))

    terminal.printResult(
      [
        describePlan(plan),
        `Arquivo: ${planPath}`,
        'Nada foi alterado ainda. Para restaurar, aplique o plano:',
        `  stardust plans apply ${plan.id} --env ${environment}`,
      ].join('\n'),
      { environment, plan, planPath },
    )
  }
}
