import { Checkbox } from './Checkbox'

export type Props = {
  options: string[]
  checkedOptions: string[]
  isReadOnly: boolean
  isVerified: boolean
  isCorrect: boolean
  onCheckboxChange: (option: string) => void
}

export const CheckboxQuestionView = ({
  options,
  checkedOptions,
  isReadOnly,
  isVerified,
  isCorrect,
  onCheckboxChange,
}: Props) => {
  return (
    <div className='flex w-full flex-col items-center'>
      <ul className='space-y-2'>
        {options.map((option) => (
          <li key={option} className={isVerified ? '[&>label]:cursor-default' : ''}>
            <Checkbox
              onCheck={() => onCheckboxChange(option)}
              isChecked={checkedOptions.includes(option)}
              isReadOnly={isReadOnly}
              isVerified={isVerified}
              isCorrect={isCorrect}
            >
              {option}
            </Checkbox>
          </li>
        ))}
      </ul>
    </div>
  )
}
