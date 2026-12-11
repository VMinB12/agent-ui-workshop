'use client'

import { getToolName, type DynamicToolUIPart, type ToolUIPart } from 'ai'
import { WrenchIcon } from 'lucide-react'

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

const getTraceStatus = (state: ToolPart['state']): 'error' | 'running' | 'pending' | undefined => {
  if (state === 'output-error') return 'error'
  if (state === 'input-available') return 'running'
  if (state === 'input-streaming') return 'pending'
  return undefined
}

export const ChatToolPart = ({ part, defaultOpen = false }: { part: ToolPart; defaultOpen?: boolean }) => (
  <Trace>
    <TraceCollapsible defaultOpen={defaultOpen}>
      <TraceCollapsibleTrigger>
        <TraceLine status={getTraceStatus(part.state)}>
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
  </Trace>
)
