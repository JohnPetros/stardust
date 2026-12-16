'use client'

import type { ComponentProps } from 'react'

import { useAudioContext } from '@/ui/global/hooks/useAudioContext'
import { EnergyDepletedDialogView } from './EnergyDepletedDialogView'
import { useEnergyDepletedDialog } from './useEnergyDepletedDialog'

type Props = Pick<
  ComponentProps<typeof EnergyDepletedDialogView>,
  'isOpen' | 'isRestarting' | 'onRestart' | 'onLeave'
>

export const EnergyDepletedDialog = (props: Props) => {
  const { playAudio } = useAudioContext()
  const dialog = useEnergyDepletedDialog({ isOpen: props.isOpen, playAudio })

  return <EnergyDepletedDialogView {...props} {...dialog} />
}
