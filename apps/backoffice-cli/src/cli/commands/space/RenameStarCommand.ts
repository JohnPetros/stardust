import type { BackofficeService } from '@stardust/core/backoffice/interfaces'
import type { Command, Terminal } from '@stardust/core/global/interfaces'
import { Id, Name } from '@stardust/core/global/structures'

import { CliError } from '@/errors'
import { isUuid, PlansStorage } from '@/storage'
import { describePlan } from '@/terminal'

type Input = {
  starId: string
  name: string
}

const NO_PLAN = 'Nenhum plano foi criado e nada foi alterado.'

export class RenameStarCommand implements Command<Input> {
  constructor(
    private readonly service: BackofficeService,
    private readonly plansStorage: PlansStorage,
  ) {}

  async handle(terminal: Terminal<Input>): Promise<void> {
    const environment = terminal.getEnvironment()
    const { starId, name } = this.parseInput(terminal.getInput())

    const response = await this.service
      .previewStarRename(starId, name)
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
        'Nada foi alterado ainda. Para aplicar:',
        `  stardust plans apply ${plan.id} --env ${environment}`,
      ].join('\n'),
      { environment, plan, planPath },
    )
  }

  private parseInput({ starId, name }: Input) {
    if (!isUuid(starId)) {
      throw new CliError('REFUSED', `O ID da estrela é inválido. ${NO_PLAN}`)
    }

    try {
      return { starId: Id.create(starId), name: Name.create(name.trim()) }
    } catch {
      throw new CliError(
        'REFUSED',
        `Nome inválido: informe de 3 a 100 caracteres. ${NO_PLAN}`,
      )
    }
  }
}
