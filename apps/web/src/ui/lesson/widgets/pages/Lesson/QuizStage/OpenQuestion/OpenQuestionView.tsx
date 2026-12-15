import { Input } from './Input'
import type { OpenQuestionLine } from './useOpenQuestion'

export type Props = {
  lines: OpenQuestionLine[]
  isReadOnly: boolean
  isVerified: boolean
  isCorrect: boolean
  onInputChange: (value: string, index: number) => void
}

export const OpenQuestionView = ({
  lines,
  isReadOnly,
  isVerified,
  isCorrect,
  onInputChange,
}: Props) => {
  return (
    <div className='flex w-full flex-col items-center'>
      <ul className='w-[24rem] pr-6 pb-1 md:w-max mx-auto space-y-6 overflow-x-auto'>
        {lines.map((line) => (
          <li
            key={line.key}
            style={{ marginLeft: 24 * line.indentation }}
            className='flex flex-row items-center gap-3'
          >
            {line.blocks.map((block) =>
              block.type === 'text' ? (
                <div key={block.key} className='flex gap-1 font-code text-gray-100'>
                  {block.text}
                </div>
              ) : (
                <Input
                  key={block.key}
                  aria-label={`Lacuna ${block.index + 1}`}
                  value={block.value}
                  answer={block.answer}
                  isReadOnly={isReadOnly}
                  isVerified={isVerified}
                  isCorrect={isCorrect}
                  autoCapitalize='none'
                  autoFocus={!isReadOnly && block.index === 0}
                  onChange={({ currentTarget }) =>
                    onInputChange(currentTarget.value, block.index)
                  }
                />
              ),
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
