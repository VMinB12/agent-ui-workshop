'use client'

import { PaperclipIcon, XIcon } from 'lucide-react'

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from '@/components/ui/attachment'

export type AttachmentItem = {
  id: string
  filename?: string
  mediaType?: string
  url: string
}

type ChatAttachmentsProps = {
  className?: string
  files: AttachmentItem[]
  onRemove?: (id: string) => void
  showMediaType?: boolean
  size?: 'default' | 'sm' | 'xs'
}

export const ChatAttachments = ({
  className,
  files,
  onRemove,
  showMediaType = false,
  size = 'sm',
}: ChatAttachmentsProps) => {
  if (files.length === 0) {
    return null
  }

  return (
    <AttachmentGroup className={className}>
      {files.map((file) => {
        const isImage = Boolean(file.mediaType?.startsWith('image/') && file.url)
        const label = file.filename || (isImage ? 'Image' : 'Attachment')

        return (
          <Attachment key={file.id} size={size}>
            <AttachmentMedia variant={isImage ? 'image' : 'icon'}>
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img alt={label} src={file.url} />
              ) : (
                <PaperclipIcon />
              )}
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{label}</AttachmentTitle>
              {showMediaType && file.mediaType ? (
                <AttachmentDescription>{file.mediaType}</AttachmentDescription>
              ) : null}
            </AttachmentContent>
            {onRemove ? (
              <AttachmentActions>
                <AttachmentAction aria-label={`Remove ${label}`} onClick={() => onRemove(file.id)}>
                  <XIcon />
                </AttachmentAction>
              </AttachmentActions>
            ) : null}
          </Attachment>
        )
      })}
    </AttachmentGroup>
  )
}
