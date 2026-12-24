import type { TextBlockBlocksDto } from '@stardust/core/global/entities/dtos'
import { BlockAssembly } from '@stardust/core/lesson/structures'

type Props = {
  description: string
  blocks: TextBlockBlocksDto
}

export const BlockExampleDetailsView = ({ description, blocks }: Props) => {
  const blockCounts = BlockAssembly.create(blocks.assembly).countByType().values()
  const details = [
    { label: 'Descrição', value: description },
    { label: 'Executável', value: blocks.isRunnable ? 'Sim' : 'Não' },
    {
      label: 'Número de blocos',
      value: Array.from(blockCounts).reduce((total, count) => total + count, 0),
    },
    { label: 'Número de entradas', value: blocks.inputs?.length ?? 0 },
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
