import type { RestClient } from '@stardust/core/global/interfaces'
import { Id, Integer } from '@stardust/core/global/structures'
import { BlockAssembly } from '@stardust/core/lesson/structures'

import { LessonService } from '../LessonService'

describe('LessonService', () => {
  it('should save the block draft of a question in the story attempt', async () => {
    const restClient = { put: jest.fn() } as unknown as jest.Mocked<RestClient>
    const starId = Id.create('5a0b5f0e-2f7d-4a6c-9d2e-0b1f0f4f9c11')
    const assembly = BlockAssembly.create({ stacks: [] })

    await LessonService(restClient).saveStoryAttemptBlockDraft(
      starId,
      Integer.create(2),
      assembly,
    )

    expect(restClient.put).toHaveBeenCalledWith(
      `/lesson/attempts/star/${starId.value}/block-drafts/2`,
      { assembly: assembly.dto },
    )
  })
})
