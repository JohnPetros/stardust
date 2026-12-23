import type {
  BlockAssemblyQuestionDto,
  BlockExecutionQuestionDto,
} from '@stardust/core/lesson/entities/dtos'
import { BlockCatalog } from '@stardust/core/lesson/structures'
import type { BlockType } from '@stardust/core/lesson/types'

type Props = {
  question: BlockAssemblyQuestionDto | BlockExecutionQuestionDto
}

export const BlockQuestionSummaryView = ({ question }: Props) => {
  const details = [
    {
      label: 'Tipo',
      value:
        question.type === 'block-assembly'
          ? 'Montagem com blocos'
          : 'Execução com blocos',
    },
    { label: 'Enunciado', value: question.stem },
    {
      label: 'Número de soluções aceitas',
      value:
        question.type === 'block-assembly'
          ? question.acceptedAssemblies.length
          : question.acceptedOutputs.length,
    },
    ...(question.type === 'block-execution'
      ? [
          { label: 'Entradas', value: question.inputs.join(', ') || 'Sem entradas' },
          { label: 'Cena', value: question.scene?.file ?? 'Sem cena' },
          { label: 'Número de reações', value: question.scene?.reactions.length ?? 0 },
        ]
      : []),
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
        <div className='space-y-1'>
          <dt className='text-xs text-zinc-400'>Blocos do banco</dt>
          <dd className='text-sm text-zinc-200'>
            <ul>
              {question.activity.allowedBlocks.map(({ type, maxCount }) => (
                <li key={type}>
                  {BlockCatalog.get(type as BlockType).label} ({type}):{' '}
                  {maxCount ? `até ${maxCount}` : 'sem limite'}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
      <p className='text-sm text-amber-300'>
        Esta questão só pode ser movida ou removida.
      </p>
    </div>
  )
}
