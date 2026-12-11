import {
  isToolUIPart,
  type DynamicToolUIPart,
  type FileUIPart,
  type ReasoningUIPart,
  type TextUIPart,
  type ToolUIPart,
  type UIMessage,
} from 'ai'

export type TracePart = ReasoningUIPart | ToolUIPart | DynamicToolUIPart

export type MessageRun =
  { type: 'text'; key: string; text: string } | { type: 'trace'; key: string; parts: TracePart[] }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export const isTextPart = (part: unknown): part is TextUIPart =>
  isRecord(part) && part.type === 'text' && typeof part.text === 'string'

export const isReasoningPart = (part: unknown): part is ReasoningUIPart =>
  isRecord(part) && part.type === 'reasoning' && typeof part.text === 'string'

export const isFilePart = (part: unknown): part is FileUIPart =>
  isRecord(part) &&
  part.type === 'file' &&
  typeof part.mediaType === 'string' &&
  typeof part.url === 'string' &&
  (typeof part.filename === 'string' || typeof part.filename === 'undefined')

export const getMessageFileParts = (message: UIMessage): Array<FileUIPart & { id: string }> =>
  message.parts.filter(isFilePart).map((part, index) => ({ ...part, id: `${message.id}-file-${index}` }))

// Groups consecutive reasoning and tool parts into a single Trace run in chronological order.
export const groupMessageParts = (message: UIMessage): MessageRun[] => {
  const runs: MessageRun[] = []

  message.parts.forEach((part, index) => {
    const last = runs.at(-1)

    if (isTextPart(part)) {
      if (last?.type === 'text') {
        last.text += part.text
      } else if (part.text.length > 0) {
        runs.push({ type: 'text', key: `${message.id}-text-${index}`, text: part.text })
      }
      return
    }

    if (isReasoningPart(part) || isToolUIPart(part)) {
      if (last?.type === 'trace') {
        last.parts.push(part)
      } else {
        runs.push({ type: 'trace', key: `${message.id}-trace-${index}`, parts: [part] })
      }
    }
  })

  return runs
}
