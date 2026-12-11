'use client'

import type { ChatStatus, UIMessage } from 'ai'

import { Persona, type PersonaState } from '@/components/ai-elements/persona'
import { Bubble, BubbleContent } from '@/components/ui/bubble'
import { Message, MessageContent } from '@/components/ui/message'
import { cn } from '@/lib/utils'

import { ChatAttachments } from './chat-attachments'
import { getMessageFileParts, groupMessageParts } from './chat-message-parts'
import { ChatTrace } from './chat-trace'
import { Markdown } from './markdown'

type ChatMessageRowProps = {
  message: UIMessage
  status: ChatStatus
  isLastAssistantMessage: boolean
}

export const ChatMessageRow = ({ message, status, isLastAssistantMessage }: ChatMessageRowProps) => {
  const fileParts = getMessageFileParts(message)
  const runs = groupMessageParts(message)
  const isAssistant = message.role !== 'user'
  const isStreaming = isAssistant && isLastAssistantMessage && status === 'streaming'
  const assistantPersonaState: PersonaState = isStreaming ? 'streaming' : 'idle'
  const userText = isAssistant
    ? ''
    : runs
        .filter((run) => run.type === 'text')
        .map((run) => run.text)
        .join('')

  return (
    <div className={cn('flex gap-2', isAssistant ? 'items-start' : 'items-end justify-end')}>
      {isAssistant ? (
        isLastAssistantMessage ? (
          <Persona
            className={cn(
              'size-5 shrink-0 opacity-75 transition-transform duration-300 dark:opacity-90',
              assistantPersonaState === 'streaming' ? 'scale-110' : 'scale-100',
            )}
            state={assistantPersonaState}
            variant="command"
          />
        ) : (
          <div aria-hidden className="size-5 shrink-0" />
        )
      ) : null}

      <Message align={isAssistant ? 'start' : 'end'}>
        <MessageContent>
          {isAssistant ? (
            runs.map((run) =>
              run.type === 'text' ? (
                <Markdown className="chat-assistant-copy" key={run.key}>
                  {run.text}
                </Markdown>
              ) : (
                <ChatTrace isStreaming={isStreaming} key={run.key} parts={run.parts} />
              ),
            )
          ) : userText ? (
            <Bubble align="end" variant="muted">
              <BubbleContent className="chat-user-bubble text-chat-user-foreground">
                <Markdown>{userText}</Markdown>
              </BubbleContent>
            </Bubble>
          ) : null}
          <ChatAttachments className="mt-1 w-full" files={fileParts} showMediaType />
        </MessageContent>
      </Message>
    </div>
  )
}
