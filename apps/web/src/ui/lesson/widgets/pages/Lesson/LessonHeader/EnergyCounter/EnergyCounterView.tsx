type Props = {
  livesCount: number
}

export const EnergyCounterView = ({ livesCount }: Props) => {
  return (
    <p className='flex items-center gap-1 px-1 text-theme-reward lg:gap-2 lg:px-0'>
      <svg aria-hidden='true' viewBox='0 0 24 24' className='size-5 fill-current'>
        <path d='M13 2L4 14h6l-1 8 9-12h-6z' />
      </svg>
      <span className='sr-only text-xs font-medium text-theme-text-secondary lg:not-sr-only'>
        Energia
      </span>
      <span className='text-sm font-semibold lg:text-base'>{livesCount}</span>
    </p>
  )
}
