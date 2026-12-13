import { render, screen } from '@testing-library/react'

import { SignInForm } from '..'

const mockClientEnv: Record<string, string> = {}

jest.mock('@/constants', () => {
  const constants = jest.requireActual('@/constants')
  return {
    ...constants,
    get CLIENT_ENV() {
      return { ...constants.CLIENT_ENV, ...mockClientEnv }
    },
  }
})

describe('SignInForm default values', () => {
  const env = process.env as Record<string, string | undefined>
  const originalNodeEnv = env.NODE_ENV

  beforeEach(() => {
    mockClientEnv.stardustServerUrl = 'http://localhost:3334'
  })

  afterEach(() => {
    env.NODE_ENV = originalNodeEnv
  })

  const Widget = () => (
    <SignInForm
      onSubmit={jest.fn()}
      unconfirmedEmail={null}
      isResendingEmail={false}
      onResendEmail={jest.fn()}
    />
  )

  it('should prefill the local seed explorer account under next dev against a local Server', () => {
    env.NODE_ENV = 'development'

    render(Widget())

    expect(screen.getByTestId('email-input')).toHaveValue(
      'stardust.app.team+explorer@gmail.com',
    )
    expect(screen.getByTestId('password-input')).toHaveValue('StardustExplorer123!')
  })

  it('should not prefill the form under next dev against a remote Server', () => {
    env.NODE_ENV = 'development'
    mockClientEnv.stardustServerUrl = 'https://server-staging.stardust-app.com.br'

    render(Widget())

    expect(screen.getByTestId('email-input')).toHaveValue('')
    expect(screen.getByTestId('password-input')).toHaveValue('')
  })

  it('should not prefill the form in a deployed build', () => {
    env.NODE_ENV = 'production'

    render(Widget())

    expect(screen.getByTestId('email-input')).toHaveValue('')
    expect(screen.getByTestId('password-input')).toHaveValue('')
  })
})
