import type { TextBlockLottieDto } from '@stardust/core/global/entities/dtos'

type Props = {
  description: string
  lottie: TextBlockLottieDto
}

export const BlockLottieDetailsView = ({ description, lottie }: Props) => {
  const details = [
    { label: 'Arquivo', value: lottie.fileName },
    { label: 'Descrição', value: description },
    { label: 'Legenda', value: lottie.caption ?? 'Sem legenda' },
    { label: 'Blocos seguintes em destaque', value: lottie.highlightedBlocksCount },
  ]

  return (
    <div className='space-y-3'>
      <dl className='space-y-3'>
        {details.map(({ label, value }) => (
          <div key={label} className='space-y-1'>
            <dt className='text-xs text-zinc-400'>{label}</dt>
            <dd className='break-words text-sm text-zinc-200'>{value}</dd>
          </div>
        ))}
      </dl>
      <p className='text-sm text-amber-300'>Este bloco só pode ser movido ou removido.</p>
    </div>
  )
}
