import type { BackofficeService } from '@stardust/core/backoffice/interfaces'
import type { Command, Terminal } from '@stardust/core/global/interfaces'
import type { GalaxyTreeDto } from '@stardust/core/space/entities/dtos'

import { CliError } from '@/errors'
import { quoteContent, toVisibleText } from '@/terminal'

const GALAXY_STATUS_LABELS: Record<GalaxyTreeDto['status'], string> = {
  published: 'publicada',
  announced: 'anunciada',
  unpublished: 'não publicada',
}

function describeStar(star: GalaxyTreeDto['planets'][number]['stars'][number]): string {
  const availability = star.isAvailable ? '' : ' (indisponível)'

  return `    ${star.number}. ${quoteContent(star.name)} | link ${quoteContent(star.slug)} | id ${toVisibleText(star.id)}${availability}`
}

function describeGalaxy(galaxy: GalaxyTreeDto): string[] {
  const status = GALAXY_STATUS_LABELS[galaxy.status] ?? toVisibleText(galaxy.status)
  const planets = galaxy.planets.flatMap((planet) => [
    `  Planeta ${planet.position}: ${quoteContent(planet.name)}`,
    ...planet.stars.map(describeStar),
  ])

  return [
    `Galáxia ${galaxy.position}: ${quoteContent(galaxy.name)} [${status}]`,
    ...planets,
  ]
}

export class ListStarsCommand implements Command {
  constructor(private readonly service: BackofficeService) {}

  async handle(terminal: Terminal): Promise<void> {
    const environment = terminal.getEnvironment()
    const response = await this.service
      .fetchGalaxyTree()
      .catch((error) => CliError.rethrow(error, 'Nada foi alterado.'))
    if (response.isFailure) {
      throw CliError.fromResponse(response, environment).withConsequence(
        'Nada foi alterado.',
      )
    }

    const galaxies = response.body
    const lines = galaxies.flatMap(describeGalaxy)
    if (lines.length === 0) lines.push('Nenhuma galáxia encontrada.')

    terminal.printResult([`Ambiente: ${environment}`, ...lines].join('\n'), {
      environment,
      galaxies,
    })
  }
}
