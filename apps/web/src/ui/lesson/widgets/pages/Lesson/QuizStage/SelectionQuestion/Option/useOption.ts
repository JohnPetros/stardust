export type OptionState = 'idle' | 'selected' | 'incorrect' | 'correct' | 'approved'

export type OptionAppearance = OptionState | 'locked'

// Trechos de código e valores usam a fonte monoespaçada; frases usam a fonte de texto.
const CODE_CHARACTERS = /[=(){}[\]<>+*/"'_]/
const CONSECUTIVE_WORDS = /[A-Za-zÀ-ÿ]+,?\s+[A-Za-zÀ-ÿ]+/

type Params = {
  label: string
  state: OptionState
  isDisabled: boolean
  onSelect: () => void
}

export function useOption({ label, state, isDisabled, onSelect }: Params) {
  const appearance: OptionAppearance = state === 'idle' && isDisabled ? 'locked' : state
  const isProse = !CODE_CHARACTERS.test(label) && CONSECUTIVE_WORDS.test(label)

  function handleSelect() {
    if (isDisabled) return
    onSelect()
  }

  return {
    appearance,
    isProse,
    handleSelect,
  }
}
