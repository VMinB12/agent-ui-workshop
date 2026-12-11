'use client'

import type { ChatStatus, FileUIPart } from 'ai'
import { CornerDownLeftIcon, PlusIcon, SquareIcon } from 'lucide-react'
import { nanoid } from 'nanoid'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Suggestion, Suggestions } from '@/components/ai-elements/suggestion'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from '@/components/ui/input-group'
import { Spinner } from '@/components/ui/spinner'

import { ChatAttachments, type AttachmentItem } from './chat-attachments'

export type PromptSubmitPayload = {
  text: string
  files: FileUIPart[]
}

type PendingAttachment = AttachmentItem & {
  file: File
}

type ChatPromptProps = {
  isConversationEmpty: boolean
  status: ChatStatus
  onStop: () => void
  onSubmit: (message: PromptSubmitPayload) => Promise<void> | void
  starterSuggestions: string[]
}

const fileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })

export const ChatPrompt = ({ isConversationEmpty, status, onStop, onSubmit, starterSuggestions }: ChatPromptProps) => {
  const [input, setInput] = useState('')
  const [attachments, setAttachments] = useState<PendingAttachment[]>([])
  const [hasDismissedSuggestions, setHasDismissedSuggestions] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const attachmentsRef = useRef(attachments)

  const isGenerating = status === 'submitted' || status === 'streaming'
  const canSubmit = input.trim().length > 0 || attachments.length > 0
  const shouldShowSuggestions = isConversationEmpty && starterSuggestions.length > 0 && !hasDismissedSuggestions

  useEffect(() => {
    attachmentsRef.current = attachments
  }, [attachments])

  useEffect(() => {
    return () => {
      attachmentsRef.current.forEach((item) => URL.revokeObjectURL(item.url))
    }
  }, [])

  const addFiles = useCallback((fileList: FileList | File[]) => {
    const next = Array.from(fileList).map((file) => ({
      id: nanoid(),
      file,
      filename: file.name,
      mediaType: file.type || 'application/octet-stream',
      url: URL.createObjectURL(file),
    }))

    if (next.length > 0) {
      setAttachments((prev) => [...prev, ...next])
    }
  }, [])

  const removeAttachment = useCallback((id: string) => {
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target) {
        URL.revokeObjectURL(target.url)
      }
      return prev.filter((item) => item.id !== id)
    })
  }, [])

  const submitPrompt = useCallback(async () => {
    const text = input.trim()
    if (isGenerating || (!text && attachments.length === 0)) {
      return
    }

    const pending = attachments
    setInput('')
    setAttachments([])

    try {
      const files: FileUIPart[] = await Promise.all(
        pending.map(async (item) => ({
          type: 'file',
          filename: item.filename,
          mediaType: item.mediaType ?? 'application/octet-stream',
          url: await fileToDataUrl(item.file),
        })),
      )

      await onSubmit({ text, files })
      pending.forEach((item) => URL.revokeObjectURL(item.url))
    } catch (submitError) {
      setInput(text)
      setAttachments(pending)
      throw submitError
    }
  }, [attachments, input, isGenerating, onSubmit])

  const handleSuggestionClick = useCallback(
    (suggestion: string) => {
      if (isGenerating) {
        return
      }
      setInput(suggestion)
      setHasDismissedSuggestions(true)
    },
    [isGenerating],
  )

  return (
    <div className="shrink-0">
      {shouldShowSuggestions ? (
        <Suggestions className="mb-3 flex-wrap px-1 pb-1">
          {starterSuggestions.map((suggestion) => (
            <Suggestion
              className="rounded-full border-border bg-card px-4 py-2 text-sm text-foreground shadow-sm hover:border-primary/35 hover:bg-accent"
              disabled={isGenerating}
              key={suggestion}
              onClick={handleSuggestionClick}
              suggestion={suggestion}
              variant="outline"
            />
          ))}
        </Suggestions>
      ) : null}

      <form
        className="chat-composer"
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes('Files')) {
            event.preventDefault()
          }
        }}
        onDrop={(event) => {
          if (event.dataTransfer.files.length > 0) {
            event.preventDefault()
            addFiles(event.dataTransfer.files)
          }
        }}
        onSubmit={(event) => {
          event.preventDefault()
          void submitPrompt()
        }}
      >
        <input
          className="hidden"
          multiple
          onChange={(event) => {
            if (event.currentTarget.files) {
              addFiles(event.currentTarget.files)
            }
            event.currentTarget.value = ''
          }}
          ref={fileInputRef}
          type="file"
        />

        <InputGroup className="overflow-hidden">
          {attachments.length > 0 ? (
            <InputGroupAddon align="block-start" className="px-3 pt-3 pb-0">
              <ChatAttachments className="w-full" files={attachments} onRemove={removeAttachment} size="xs" />
            </InputGroupAddon>
          ) : null}

          <InputGroupTextarea
            className="min-h-12 px-3 py-3 text-sm leading-6 placeholder:text-muted-foreground/80"
            disabled={isGenerating}
            onChange={(event) => {
              const nextValue = event.target.value
              if (nextValue.trim() !== '') {
                setHasDismissedSuggestions(true)
              }
              setInput(nextValue)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                void submitPrompt()
              }
            }}
            onPaste={(event) => {
              const files = Array.from(event.clipboardData.items)
                .filter((item) => item.kind === 'file')
                .map((item) => item.getAsFile())
                .filter((file): file is File => file !== null)

              if (files.length > 0) {
                event.preventDefault()
                addFiles(files)
              }
            }}
            placeholder="Ask a question or describe a task..."
            value={input}
          />

          <InputGroupAddon align="block-end" className="justify-between px-3 pb-3">
            <InputGroupButton
              aria-label="Add attachments"
              disabled={isGenerating}
              onClick={() => fileInputRef.current?.click()}
              size="icon-sm"
              variant="ghost"
            >
              <PlusIcon />
            </InputGroupButton>

            <InputGroupButton
              aria-label={isGenerating ? 'Stop' : 'Submit'}
              className="chat-send-button"
              disabled={!isGenerating && !canSubmit}
              onClick={isGenerating ? onStop : undefined}
              size="icon-sm"
              type={isGenerating ? 'button' : 'submit'}
              variant="default"
            >
              {status === 'submitted' ? <Spinner /> : status === 'streaming' ? <SquareIcon /> : <CornerDownLeftIcon />}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    </div>
  )
}
