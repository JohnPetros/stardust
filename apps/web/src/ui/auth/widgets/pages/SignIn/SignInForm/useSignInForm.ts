'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

import { emailSchema, passwordSchema } from '@stardust/validation/global/schemas'

import { CLIENT_ENV } from '@/constants'
import { isLocalEndpoint } from '@/constants/client-env'
import type { SignInFormFields } from './types/SignInFormFields'

const signInFormSchema = z.object({
  password: passwordSchema,
  email: emailSchema,
})

// Prefills the explorer of the local seed (`seed-accounts.json`) only under `next dev` against
// a local Server: no build (staging and production included) and no remote Server, where that
// account does not exist.
function getLocalDevelopmentDefaultValues(): SignInFormFields | undefined {
  if (process.env.NODE_ENV !== 'development') return undefined
  if (!isLocalEndpoint(CLIENT_ENV.stardustServerUrl)) return undefined
  return {
    email: 'stardust.app.team+explorer@gmail.com',
    password: 'StardustExplorer123!',
  }
}

export function useSignInForm(onFormSubmit: (fields: SignInFormFields) => Promise<void>) {
  const [isLoading, setIsloading] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInFormFields>({
    resolver: zodResolver(signInFormSchema),
    defaultValues: getLocalDevelopmentDefaultValues(),
  })

  async function handleFormSubmit(fields: SignInFormFields) {
    setIsloading(true)
    await onFormSubmit(fields)
    setIsloading(false)
  }

  return {
    isLoading,
    errors,
    register,
    handleSubmit: handleSubmit(handleFormSubmit),
  }
}
