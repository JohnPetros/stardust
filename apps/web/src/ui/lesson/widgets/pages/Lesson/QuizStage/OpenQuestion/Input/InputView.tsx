import type { ComponentProps } from 'react'

import type { InputBackground } from './InputBackground'
import { StyledContainer } from './StyledContainer'

export type Props = ComponentProps<'input'> & {
  maxLength: number
  width: string
  background: InputBackground
}

export const InputView = ({ width, background, ...inputProps }: Props) => {
  return (
    <StyledContainer background={background} width={width}>
      <input
        className='w-full bg-green-900 px-3 py-2 font-code outline-none'
        {...inputProps}
      />
    </StyledContainer>
  )
}
