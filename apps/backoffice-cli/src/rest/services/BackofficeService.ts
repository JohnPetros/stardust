import type { BackofficeService as IBackofficeService } from '@stardust/core/backoffice/interfaces'
import type { RestClient } from '@stardust/core/global/interfaces'

export const BackofficeService = (restClient: RestClient): IBackofficeService => {
  return {
    async openSession(email, password) {
      return await restClient.post('/backoffice/sessions', {
        email: email.value,
        password: password.value,
      })
    },

    async closeSession() {
      return await restClient.delete('/backoffice/sessions/current')
    },

    async fetchGalaxyTree() {
      return await restClient.get('/backoffice/galaxies')
    },

    async previewStarRename(starId, name) {
      return await restClient.post('/backoffice/star-renames/preview', {
        starId: starId.value,
        name: name.value,
      })
    },

    async previewStarRestore(starId, restoredPlanId) {
      return await restClient.post('/backoffice/star-renames/preview', {
        starId: starId.value,
        restoredPlanId: restoredPlanId.value,
      })
    },

    async applyPlan(planId, operation, credentials) {
      return await restClient.post(`/backoffice/plans/${planId.value}/apply`, {
        operation,
        credentials: credentials && {
          email: credentials.email.value,
          password: credentials.password.value,
        },
      })
    },

    async fetchPlan(planId) {
      return await restClient.get(`/backoffice/plans/${planId.value}`)
    },
  }
}
