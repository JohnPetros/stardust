type Props = {
  starName: string
  starNumber: number
  className?: string
}

export const StoryHeadingView = ({ starName, starNumber, className = '' }: Props) => {
  return (
    <div
      className={`flex flex-none items-center justify-center gap-3 bg-theme-background px-4 py-8 ${className}`}
    >
      <svg
        aria-hidden='true'
        viewBox='0 0 24 24'
        className='size-8 flex-none fill-current text-theme-reward'
      >
        <path d='M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z' />
      </svg>
      <h1 className='text-2xl font-semibold text-theme-text-primary lg:text-[22px]'>
        <span className='sr-only'>Estrela {starNumber}: </span>
        {starName}
      </h1>
    </div>
  )
}
