'use client'

import { useState } from 'react'

import { MessageResponse } from '@/components/ai-elements/message'
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace'

export const ChatReasoning = ({ text, isStreaming }: { text: string; isStreaming: boolean }) => {
  const [open, setOpen] = useState<boolean>()

  return (
    <Trace>
      <TraceCollapsible open={open ?? isStreaming} onOpenChange={setOpen}>
        <TraceCollapsibleTrigger>
          <TraceLine status={isStreaming ? 'running' : undefined}>
            <TraceTitle>{isStreaming ? 'Thinking' : 'Thought'}</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <MessageResponse>{text}</MessageResponse>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  )
}
