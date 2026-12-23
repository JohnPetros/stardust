export type BlockSceneReactionDto = {
  when: 'any-output' | { output: string }
  segment?: [number, number]
  image?: string
  showValue?: boolean
}

export type BlockSceneDto = {
  kind: 'image' | 'lottie'
  file: string
  description: string
  caption?: string
  reactions: BlockSceneReactionDto[]
}
