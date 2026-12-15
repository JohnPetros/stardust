import { render, screen } from '@testing-library/react'

import { EnergyCounterView } from '../EnergyCounterView'

describe('EnergyCounterView', () => {
  it('should show the energy label and the remaining energy', () => {
    render(<EnergyCounterView livesCount={9} />)

    expect(screen.getByText('Energia')).toBeInTheDocument()
    expect(screen.getByText('9')).toBeInTheDocument()
  })
})
