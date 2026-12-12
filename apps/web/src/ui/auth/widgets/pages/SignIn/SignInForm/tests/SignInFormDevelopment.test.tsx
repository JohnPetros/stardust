import { render, screen } from '@testing-library/react'

import { SignInForm } from '..'

jest.mock('@/constants', () => {
  const constants = jest.requireActual('@/constants')
  return { ...constants, CLIENT_ENV: { ...constants.CLIENT_ENV, mode: 'development' } }
})

describe('SignInForm in development mode', () => {
  it('should prefill the local seed explorer account', () => {
    render(
      <SignInForm
        onSubmit={jest.fn()}
        unconfirmedEmail={null}
        isResendingEmail={false}
        onResendEmail={jest.fn()}
      />,
    )

    expect(screen.getByTestId('email-input')).toHaveValue(
      'stardust.app.team+explorer@gmail.com',
    )
    expect(screen.getByTestId('password-input')).toHaveValue('StardustExplorer123!')
  })
})
