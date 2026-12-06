import type { Action, Call } from '@stardust/core/global/interfaces'
import type { SpaceService } from '@stardust/core/space/interfaces'
import { User } from '@stardust/core/global/entities'

type Response = {
  closingVideo: string | null
}

export const AccessEndingPageAction = (service: SpaceService): Action<void, Response> => {
  // The Server already orders the galaxies by position. A catalog failure never blocks
  // the thanks: the page just has no video to present.
  async function fetchClosingVideo() {
    const response = await service.fetchGalaxies()
    if (response.isFailure) return null

    const galaxy = response.body.find(({ status }) => status === 'published')
    return galaxy?.closingVideo ?? null
  }

  return {
    async handle(call: Call) {
      const user = User.create(await call.getUser())
      if (user.hasCompletedSpace.isFalse) {
        call.notFound()
      }

      return { closingVideo: await fetchClosingVideo() }
    },
  }
}
