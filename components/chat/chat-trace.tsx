'use client'

import { useState } from 'react'
import { getToolName, type DynamicToolUIPart, type ReasoningUIPart, type ToolUIPart } from 'ai'
import { BrainIcon, WrenchIcon } from 'lucide-react'

import { MessageResponse } from '@/components/ai-elements/message'
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block'
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace'

import type { TracePart } from './chat-message-parts'

type ToolPart = ToolUIPart | DynamicToolUIPart

const stateLabels: Record<ToolPart['state'], string> = {
  'input-streaming': 'Pending',
  'input-available': 'Running',
  'approval-requested': 'Awaiting approval',
  'approval-responded': 'Responded',
  'output-available': 'Completed',
  'output-error': 'Error',
  'output-denied': 'Denied',
}

const getToolStatus = (state: ToolPart['state']): 'error' | 'running' | 'pending' | undefined => {
  if (state === 'output-error') return 'error'
  if (state === 'input-available') return 'running'
  if (state === 'input-streaming') return 'pending'
  return undefined
}

const ReasoningRow = ({ part, isStreaming }: { part: ReasoningUIPart; isStreaming: boolean }) => {
  const running = isStreaming && part.state === 'streaming'
  const text = part.text.trim()
  const [open, setOpen] = useState<boolean>()

  const line = (
    <TraceLine status={running ? 'running' : undefined}>
      <TraceIcon>
        <BrainIcon />
      </TraceIcon>
      <TraceTitle>{running ? 'Thinking' : 'Thought'}</TraceTitle>
    </TraceLine>
  )

  if (!text) {
    return line
  }

  return (
    <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <MessageResponse>{text}</MessageResponse>
      </TraceCollapsibleContent>
    </TraceCollapsible>
  )
}

const ToolRow = ({ part, defaultOpen = false }: { part: ToolPart; defaultOpen?: boolean }) => (
  <TraceCollapsible defaultOpen={defaultOpen}>
    <TraceCollapsibleTrigger>
      <TraceLine status={getToolStatus(part.state)}>
        <TraceIcon>
          <WrenchIcon />
        </TraceIcon>
        <TraceTitle>
          {getToolName(part)} · {stateLabels[part.state]}
        </TraceTitle>
      </TraceLine>
    </TraceCollapsibleTrigger>
    <TraceCollapsibleContent className="flex flex-col gap-2">
      {part.input !== undefined ? (
        <div>
          <p className="mb-1 text-xs font-medium">Parameters</p>
          <CodeBlock size="sm">
            <CodeBlockContent wrap>{JSON.stringify(part.input, null, 2)}</CodeBlockContent>
          </CodeBlock>
        </div>
      ) : null}
      {part.state === 'output-error' && part.errorText ? (
        <CodeBlock size="sm" variant="destructive">
          <CodeBlockContent wrap>{part.errorText}</CodeBlockContent>
        </CodeBlock>
      ) : part.state === 'output-available' ? (
        <div>
          <p className="mb-1 text-xs font-medium">Result</p>
          <CodeBlock size="sm">
            <CodeBlockContent wrap>
              {typeof part.output === 'string' ? part.output : JSON.stringify(part.output, null, 2)}
            </CodeBlockContent>
          </CodeBlock>
        </div>
      ) : null}
    </TraceCollapsibleContent>
  </TraceCollapsible>
)

export const ChatTrace = ({
  parts,
  isStreaming = false,
  defaultToolOpen = false,
}: {
  parts: TracePart[]
  isStreaming?: boolean
  defaultToolOpen?: boolean
}) => (
  <Trace>
    {parts.map((part, index) =>
      part.type === 'reasoning' ? (
        <ReasoningRow isStreaming={isStreaming} key={`reasoning-${index}`} part={part} />
      ) : (
        <ToolRow defaultOpen={defaultToolOpen} key={part.toolCallId} part={part} />
      ),
    )}
  </Trace>
)
