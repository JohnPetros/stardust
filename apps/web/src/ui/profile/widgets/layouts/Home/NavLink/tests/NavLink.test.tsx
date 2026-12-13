import { render, screen } from '@testing-library/react'

import { useNavigationProvider } from '@/ui/global/hooks/useNavigationProvider'
import { NavLink } from '..'

jest.mock('@/ui/global/hooks/useNavigationProvider', () => ({
  useNavigationProvider: jest.fn(),
}))

jest.mock('@/ui/profile/widgets/layouts/Home/NavLink/NavLinkView', () => ({
  NavLinkView: ({ isActive }: { isActive: boolean }) => (
    <span data-testid='nav-link' data-active={String(isActive)} />
  ),
}))

describe('NavLink', () => {
  function renderAt(currentRoute: string, route: string) {
    jest
      .mocked(useNavigationProvider)
      .mockReturnValue({ currentRoute } as ReturnType<typeof useNavigationProvider>)

    render(<NavLink route={route} label='Aprender' icon='graduation-cap' />)

    return screen.getByTestId('nav-link').getAttribute('data-active')
  }

  it('should be active on its own route', () => {
    expect(renderAt('/shop', '/shop')).toBe('true')
  })

  it.each(['/space/logica-de-programacao', '/space/galaxies'])(
    'should keep the space link active on %s',
    (currentRoute) => {
      expect(renderAt(currentRoute, '/space')).toBe('true')
    },
  )

  it('should not be active on a route that only shares the prefix text', () => {
    expect(renderAt('/spaceship', '/space')).toBe('false')
  })

  it('should not extend the nested match to the other links', () => {
    expect(renderAt('/shop/rockets', '/shop')).toBe('false')
  })
})
