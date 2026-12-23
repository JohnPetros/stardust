import type { KeyboardEvent, RefObject } from 'react'
import dynamic from 'next/dynamic'

import { AlertDialog } from '@/ui/global/widgets/components/AlertDialog'
import type { AlertDialogRef } from '@/ui/global/widgets/components/AlertDialog/types'
import { Button } from '@/ui/global/widgets/components/Button'
import { Console } from '@/ui/global/widgets/components/Console'
import type { ConsoleRef } from '@/ui/global/widgets/components/Console/types'
import { type CodeTokenKind, getCodeLines } from './getCodeLines'
import type { BlockWorkspaceProps, BlockWorkspaceStatus } from './types'
import type { BlockWorkspaceTab } from './useBlockWorkspace'

// Blockly needs the DOM, and only pages with blocks load it.
const BlocklyCanvas = dynamic(
  () => import('./BlocklyCanvas').then((module) => module.BlocklyCanvas),
  { ssr: false },
)

const TOOL_STYLES =
  'h-[44px] w-auto gap-1.5 rounded border border-theme-border bg-transparent px-4 text-theme-text-primary disabled:opacity-40 lg:h-8'

const VERIFY_STYLES = `${TOOL_STYLES} flex-1 whitespace-nowrap border-theme-action bg-theme-action px-2 text-theme-canvas lg:flex-none lg:px-4`

const NOTICE_STYLES =
  'rounded-theme border border-[color-mix(in_srgb,var(--theme-reward)_45%,transparent)] bg-theme-story-tip-background px-3 py-1.5 text-theme-reward'

const STATUS_STYLES: Partial<Record<BlockWorkspaceStatus, string>> = {
  approved: 'text-theme-success',
  rejected: 'text-theme-danger',
  running: 'text-theme-text-secondary',
  loose: 'text-theme-reward',
  technical: NOTICE_STYLES,
  save: NOTICE_STYLES,
  waiting: NOTICE_STYLES,
}

const CLOUD_PATH = 'M7 18a4 4 0 0 1-.6-7.9A6 6 0 0 1 18 9.5 4 4 0 0 1 17 18z'

const STATUS_ICON_PATHS: Partial<Record<BlockWorkspaceStatus, string>> = {
  approved: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12.5l3 3 5-6',
  rejected: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9 9l6 6M15 9l-6 6',
  loose: 'M4 9h5V6a2 2 0 1 1 4 0v3h5v5h-3a2 2 0 1 0 0 4h3v3H4z',
  verifying: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3',
  running: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3',
  technical: `${CLOUD_PATH}M10.5 11.5l3 3M13.5 11.5l-3 3`,
  save: `${CLOUD_PATH}M4 4l16 16`,
  waiting: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
}

const TAB_ICON_PATHS: Record<BlockWorkspaceTab, string> = {
  blocks: 'M4 9h5V4h6v5h5v6h-5v5H9v-5H4z',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5',
}

const TAB_LABELS: Record<BlockWorkspaceTab, string> = {
  blocks: 'Blocos',
  code: 'Código',
}

const Icon = ({ path }: { path: string }) => (
  <svg
    aria-hidden='true'
    viewBox='0 0 24 24'
    className='size-4 flex-none fill-none stroke-current stroke-2'
    strokeLinecap='round'
    strokeLinejoin='round'
  >
    <path d={path} />
  </svg>
)

type TabsProps = {
  activeTab: BlockWorkspaceTab
  onTabChange: (tab: BlockWorkspaceTab) => void
  onTabKeyDown: (event: KeyboardEvent<HTMLElement>) => void
}

const Tabs = ({ activeTab, onTabChange, onTabKeyDown }: TabsProps) => (
  <div
    role='tablist'
    aria-label='Visualização da montagem'
    onKeyDown={onTabKeyDown}
    className='flex items-center gap-1 rounded-md bg-theme-background p-0.5'
  >
    {(['blocks', 'code'] as const).map((tab) => (
      <button
        key={tab}
        type='button'
        role='tab'
        data-tab={tab}
        aria-selected={activeTab === tab}
        tabIndex={activeTab === tab ? 0 : -1}
        onClick={() => onTabChange(tab)}
        className={`flex h-[44px] items-center gap-1.5 rounded px-4 text-sm lg:h-7 lg:px-3 ${
          activeTab === tab
            ? 'bg-theme-border-quiet text-theme-text-primary'
            : 'font-medium text-theme-text-secondary'
        }`}
      >
        <Icon path={TAB_ICON_PATHS[tab]} />
        {TAB_LABELS[tab]}
      </button>
    ))}
  </div>
)

type StatusProps = {
  status: BlockWorkspaceStatus
  message: string | null
  onSaveRetry?: () => void
}

const Status = ({ status, message, onSaveRetry }: StatusProps) => (
  <div
    role='status'
    aria-live='polite'
    className='order-3 flex min-w-0 basis-full items-center justify-center lg:order-2 lg:flex-1 lg:basis-0'
  >
    {message && (
      <div
        className={`flex w-full flex-wrap items-center gap-2 text-sm font-medium leading-5 lg:w-auto ${STATUS_STYLES[status] ?? 'text-theme-text-secondary'}`}
      >
        <Icon path={STATUS_ICON_PATHS[status] ?? ''} />
        <span className='min-w-0 flex-1'>{message}</span>
        {status === 'save' && (
          <button
            type='button'
            onClick={onSaveRetry}
            className='h-[44px] basis-full rounded border border-current px-3 text-theme-text-primary lg:h-8 lg:basis-auto'
          >
            Tentar novamente
          </button>
        )}
      </div>
    )}
  </div>
)

type ActionsProps = Pick<
  BlockWorkspaceProps,
  'kind' | 'mode' | 'canRun' | 'canVerify' | 'canRestore' | 'onRun' | 'onVerify'
> & {
  status: BlockWorkspaceStatus
  hasRun: boolean
  onRestoreClick: () => void
}

const Actions = ({
  kind,
  status,
  hasRun,
  canRun,
  canVerify,
  canRestore,
  onRun,
  onVerify,
  onRestoreClick,
}: ActionsProps) => {
  const isQuestion = kind === 'question'
  if (!isQuestion && !hasRun) return null

  return (
    <div
      className={`order-2 flex items-center gap-2 lg:order-3 lg:w-auto ${isQuestion ? 'w-full' : ''}`}
    >
      {isQuestion && (
        <Button
          aria-label='Restaurar montagem inicial'
          disabled={!canRestore}
          onClick={onRestoreClick}
          className={`${TOOL_STYLES} w-[44px] px-0 lg:w-auto lg:px-3`}
        >
          <Icon path='M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5' />
          <span className='hidden lg:inline'>Restaurar</span>
        </Button>
      )}
      {hasRun && (
        <Button
          disabled={!canRun}
          onClick={onRun}
          className={`${TOOL_STYLES} ${isQuestion ? 'flex-1 lg:flex-none' : ''}`}
        >
          Executar
        </Button>
      )}
      {isQuestion && (
        <Button disabled={!canVerify} onClick={onVerify} className={VERIFY_STYLES}>
          {status === 'verifying' ? 'Verificando…' : 'Verificar resposta'}
        </Button>
      )}
    </div>
  )
}

const CODE_STYLES: Record<CodeTokenKind, string> = {
  keyword: 'text-theme-success',
  call: 'text-theme-success',
  number: 'text-sky-300',
  string: 'text-theme-reward',
  plain: 'text-theme-text-primary',
}

const CodeListing = ({ code }: { code: string }) => (
  <ol aria-label='Código gerado' className='font-code text-sm leading-8'>
    {getCodeLines(code).map((tokens, index) => (
      <li key={`${index}-${tokens.length}`} className='flex gap-4'>
        <span
          aria-hidden='true'
          className='w-4 flex-none select-none text-right text-theme-text-secondary'
        >
          {index + 1}
        </span>
        <code className='min-w-0 flex-1 whitespace-pre-wrap break-words'>
          {tokens.map((token, position) => (
            <span key={`${position}-${token.text}`} className={CODE_STYLES[token.kind]}>
              {token.text}
            </span>
          ))}
        </code>
      </li>
    ))}
  </ol>
)

const CodePanel = ({ code }: { code: string }) => (
  <div className='flex h-full flex-col gap-3 overflow-auto px-3 py-2 lg:px-4'>
    <p className='flex items-center gap-2 text-xs font-medium text-theme-text-secondary'>
      <Icon path='M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3' />
      Código Delégua gerado pelos blocos · somente leitura
    </p>
    <CodeListing code={code} />
  </div>
)

const RestoreDialog = ({
  dialogRef,
  onConfirm,
  onCancel,
  onOpenChange,
}: {
  dialogRef: RefObject<AlertDialogRef | null>
  onConfirm: () => void
  onCancel: () => void
  onOpenChange: (isOpen: boolean) => void
}) => (
  <AlertDialog
    ref={dialogRef}
    type='generic'
    title='Voltar para a montagem inicial?'
    onOpenChange={onOpenChange}
    body={
      <p className='text-center text-sm text-theme-text-secondary'>
        As alterações desta atividade serão descartadas. A energia da nave e o restante da
        história não mudam.
      </p>
    }
    action={
      <Button onClick={onConfirm} className='bg-theme-danger'>
        Descartar alterações
      </Button>
    }
    cancel={
      <Button
        onClick={onCancel}
        className='border border-theme-border bg-transparent text-theme-text-primary'
      >
        Cancelar
      </Button>
    }
  />
)

type Props = BlockWorkspaceProps & {
  status: BlockWorkspaceStatus
  activeTab: BlockWorkspaceTab
  statusMessage: string | null
  looseBlockIds: string[]
  restoreDialogRef: RefObject<AlertDialogRef | null>
  consoleRef: RefObject<ConsoleRef | null>
  onTabChange: (tab: BlockWorkspaceTab) => void
  onTabKeyDown: (event: KeyboardEvent<HTMLElement>) => void
  onRestoreClick: () => void
  onRestoreDialogConfirm: () => void
  onRestoreDialogCancel: () => void
  onRestoreDialogOpenChange: (isOpen: boolean) => void
}

function getBodyHeight(kind: Props['kind'], mode: Props['mode']) {
  if (kind !== 'question') return 'h-[240px]'

  return mode === 'assemble' ? 'h-[304px] lg:h-[416px]' : 'h-[304px] lg:h-[320px]'
}

const Body = (props: Props) => {
  const isEditable = props.kind === 'question' && !props.isApproved

  return (
    <div
      className={`border-t border-theme-border-quiet ${getBodyHeight(props.kind, props.mode)}`}
    >
      <div
        role='tabpanel'
        aria-label={TAB_LABELS.blocks}
        className={props.activeTab === 'blocks' ? 'h-full' : 'hidden'}
      >
        <BlocklyCanvas
          assembly={props.assembly}
          activity={isEditable ? props.activity : undefined}
          isReadOnly={props.isLocked ?? false}
          errorBlockId={props.errorBlockId ?? null}
          looseBlockIds={props.looseBlockIds}
          onChange={props.onAssemblyChange ?? (() => {})}
          onFailure={props.onCanvasFailure}
        />
      </div>
      {props.activeTab === 'code' && (
        <div role='tabpanel' aria-label={TAB_LABELS.code} className='h-full'>
          <CodePanel code={props.code} />
        </div>
      )}
    </div>
  )
}

// The Console panel is as tall as this asks, and 60% of it shows when open.
const CONSOLE_HEIGHT = 150
// A loop can write thousands of lines, too many to draw at once.
const CONSOLE_LINES_LIMIT = 200

function getConsoleOutputs({ output, isRunning }: Props) {
  if (isRunning) return ['Executando a montagem atual…']

  const lines = output?.lines ?? []
  const shownLines =
    lines.length > CONSOLE_LINES_LIMIT
      ? [
          `Mostrando as últimas ${CONSOLE_LINES_LIMIT} linhas.`,
          ...lines.slice(-CONSOLE_LINES_LIMIT),
        ]
      : lines
  // The error comes first, so that a long output does not push it out of sight.
  return output?.errorMessage ? [output.errorMessage, ...shownLines] : shownLines
}

export const BlockWorkspaceView = (props: Props) => {
  const { kind, mode, status, activeTab, onRun } = props
  const hasRun =
    (kind === 'question' && mode === 'run') || (kind === 'example' && !!onRun)

  return (
    <div
      data-block-workspace=''
      data-kind={kind}
      data-status={status}
      className='w-full min-w-0 overflow-hidden rounded-md bg-theme-surface text-theme-text-primary'
    >
      <div className='flex min-h-12 flex-wrap items-center justify-between gap-2 p-2 lg:flex-nowrap lg:gap-3'>
        <div className='order-1'>
          <Tabs
            activeTab={activeTab}
            onTabChange={props.onTabChange}
            onTabKeyDown={props.onTabKeyDown}
          />
        </div>
        <Status
          status={kind === 'history' ? 'approved' : status}
          message={props.statusMessage}
          onSaveRetry={props.onSaveRetry}
        />
        <Actions {...props} hasRun={hasRun} />
      </div>
      {/* The Console anchors to the bottom of this box and slides out of it. */}
      <div className='relative overflow-hidden'>
        <Body {...props} />
        {hasRun && (
          <section aria-label='Saída' aria-live='polite'>
            <Console
              ref={props.consoleRef}
              outputs={getConsoleOutputs(props)}
              height={CONSOLE_HEIGHT}
              isScrollable
            />
          </section>
        )}
      </div>
      {kind === 'question' && (
        <RestoreDialog
          dialogRef={props.restoreDialogRef}
          onConfirm={props.onRestoreDialogConfirm}
          onCancel={props.onRestoreDialogCancel}
          onOpenChange={props.onRestoreDialogOpenChange}
        />
      )}
    </div>
  )
}
