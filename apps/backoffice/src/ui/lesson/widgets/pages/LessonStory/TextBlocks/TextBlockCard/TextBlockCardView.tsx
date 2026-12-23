import type { AudioVoiceDto } from '@stardust/core/lesson/structures/dtos'

import { Collapsible, CollapsibleContent } from '@/ui/shadcn/components/collapsible'
import type { TextBlockEditorItem } from '../../types'
import { BlockActions } from './BlockActions'
import { BlockAudioControls } from './BlockAudioControls'
import { BlockContentField } from './BlockContentField'
import { BlockExampleDetails } from './BlockExampleDetails'
import { BlockLottieDetails } from './BlockLottieDetails'
import { BlockPictureField } from './BlockPictureField'
import { BlockPreview } from './BlockPreview'
import { BlockRunnableField } from './BlockRunnableField'
import { BlockTypeBadge } from './BlockTypeBadge'

type Props = {
  item: TextBlockEditorItem
  isExpanded: boolean
  previewContent: string
  isLottie: boolean
  isBlocks: boolean
  canShowPictureField: boolean
  canShowRunnableField: boolean
  canHaveAudio: boolean
  hasStoredAudioFile: boolean
  isGenerateAudioDisabled: boolean
  audioVoices: AudioVoiceDto[]
  isGeneratingAudio: boolean
  isRemovingAudio: boolean
  contentLabel: string
  onExpand: (blockId: string) => void
  onRemove: (blockId: string) => void
  onContentChange: (blockId: string, content: string) => void
  onPictureChange: (blockId: string, picture?: string) => void
  onRunnableChange: (blockId: string, isRunnable: boolean) => void
  onAudioVoiceChange: (blockId: string, voice: AudioVoiceDto['value']) => void
  onGenerateAudio: (blockId: string) => void
  onCancelAudio: (blockId: string) => void
  onRemoveAudio: (blockId: string) => void
}

function getCardClassName(isGeneratingAudio: boolean) {
  return isGeneratingAudio
    ? 'w-full rounded-2xl border border-amber-400/70 bg-zinc-950/60 pl-10'
    : 'w-full rounded-2xl border border-zinc-800 bg-zinc-950/60 pl-10'
}

export const TextBlockCardView = ({
  item,
  isExpanded,
  previewContent,
  isLottie,
  isBlocks,
  canShowPictureField,
  canShowRunnableField,
  canHaveAudio,
  hasStoredAudioFile,
  isGenerateAudioDisabled,
  audioVoices,
  isGeneratingAudio,
  isRemovingAudio,
  contentLabel,
  onExpand,
  onRemove,
  onContentChange,
  onPictureChange,
  onRunnableChange,
  onAudioVoiceChange,
  onGenerateAudio,
  onCancelAudio,
  onRemoveAudio,
}: Props) => {
  return (
    <Collapsible open={isExpanded} className={getCardClassName(isGeneratingAudio)}>
      <div className='flex items-start justify-between gap-4 p-4'>
        <button
          type='button'
          className='flex flex-1 flex-col items-start gap-3 text-left'
          onClick={() => onExpand(item.id)}
        >
          <div className='flex flex-wrap items-center gap-3'>
            <BlockTypeBadge type={item.type} />
            <BlockPreview preview={previewContent} picture={item.picture} />
          </div>
        </button>
        <BlockActions
          isExpanded={isExpanded}
          hasPicture={Boolean(item.picture)}
          onExpand={() => onExpand(item.id)}
          onRemove={() => onRemove(item.id)}
        />
      </div>

      <CollapsibleContent className='border-t border-zinc-800 px-4 py-4'>
        <div className='space-y-4'>
          {isLottie && item.lottie && (
            <BlockLottieDetails description={item.content} lottie={item.lottie} />
          )}
          {isBlocks && item.blocks && (
            <BlockExampleDetails description={item.content} blocks={item.blocks} />
          )}
          {!isLottie && !isBlocks && (
            <BlockContentField
              label={contentLabel}
              value={item.content}
              onChange={(content) => onContentChange(item.id, content)}
            />
          )}
          {canHaveAudio ? (
            <BlockAudioControls
              item={item}
              voices={audioVoices}
              hasStoredAudioFile={hasStoredAudioFile}
              isGenerating={isGeneratingAudio}
              isRemoving={isRemovingAudio}
              isGenerateDisabled={isGenerateAudioDisabled}
              onVoiceChange={(voice) => onAudioVoiceChange(item.id, voice)}
              onGenerate={() => onGenerateAudio(item.id)}
              onCancel={() => onCancelAudio(item.id)}
              onRemove={() => onRemoveAudio(item.id)}
            />
          ) : null}
          {canShowPictureField && (
            <BlockPictureField
              picture={item.picture}
              isRequired={item.type === 'image'}
              onChange={(picture) => onPictureChange(item.id, picture)}
            />
          )}
          {canShowRunnableField && (
            <BlockRunnableField
              isRunnable={Boolean(item.isRunnable)}
              onChange={(isRunnable) => onRunnableChange(item.id, isRunnable)}
            />
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
