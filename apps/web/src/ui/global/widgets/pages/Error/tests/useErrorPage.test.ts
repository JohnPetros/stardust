import { renderHook, waitFor } from '@testing-library/react'
import { type Mock, mock } from 'ts-jest-mocker'

import type { TelemetryProvider } from '@stardust/core/global/interfaces'
import type { NotificationService } from '@stardust/core/notification/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { useErrorPage } from '../useErrorPage'

const mockClientEnv = { mode: 'production' }

jest.mock('@/constants', () => {
  const constants = jest.requireActual('@/constants')
  return {
    ...constants,
    get CLIENT_ENV() {
      return { ...constants.CLIENT_ENV, ...mockClientEnv }
    },
  }
})

describe('useErrorPage', () => {
  let telemetryProvider: Mock<TelemetryProvider>
  let notificationService: Mock<NotificationService>
  const error = new Error('Something broke')

  const Hook = () =>
    renderHook(() => useErrorPage({ telemetryProvider, notificationService, error }))

  beforeEach(() => {
    telemetryProvider = mock<TelemetryProvider>()
    notificationService = mock<NotificationService>()
    telemetryProvider.trackError.mockImplementation()
    notificationService.sendErrorNotification.mockResolvedValue(new RestResponse())
  })

  it.each(['production', 'staging'])('should report the error in %s', async (mode) => {
    mockClientEnv.mode = mode

    Hook()

    await waitFor(() =>
      expect(notificationService.sendErrorNotification).toHaveBeenCalledWith(
        'web',
        error.message,
      ),
    )
    expect(telemetryProvider.trackError).toHaveBeenCalledWith(error)
  })

  it.each(['development', 'testing'])('should not report the error in %s', (mode) => {
    mockClientEnv.mode = mode

    Hook()

    expect(notificationService.sendErrorNotification).not.toHaveBeenCalled()
    expect(telemetryProvider.trackError).not.toHaveBeenCalled()
  })
})
