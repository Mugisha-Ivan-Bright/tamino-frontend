let inlineKey = 0
export function resetInlineKey() { inlineKey = 0 }

function renderInline(text: string, onMention?: (username: string) => void): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  const regex = /(`[^`]+`)|(@\w[\w.]+)|(\*\*[^*]+\*\*)|(https?:\/\/[^\s]+)/g
  let lastIdx = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(<span key={`t${inlineKey++}`}>{text.slice(lastIdx, match.index)}</span>)
    }
    if (match[1]) {
      nodes.push(
        <code key={`c${inlineKey++}`} className="text-[10px] bg-bg4 text-p1 border border-border2 rounded px-1">
          {match[1].slice(1, -1)}
        </code>,
      )
    } else if (match[2]) {
      const mention = match[2]
      nodes.push(
        <span
          key={`m${inlineKey++}`}
          className="text-p0 bg-p6 rounded px-0.5 text-[10px] cursor-pointer hover:bg-p5 hover:text-white"
          onClick={() => onMention?.(mention.slice(1))}
          tabIndex={0}
          role="button"
          aria-label={`Mention ${mention.slice(1)}`}
          onKeyDown={(e) => { if (e.key === 'Enter') onMention?.(mention.slice(1)) }}
        >
          {mention}
        </span>,
      )
    } else if (match[3]) {
      nodes.push(
        <strong key={`b${inlineKey++}`} className="text-white">
          {match[3].slice(2, -2)}
        </strong>,
      )
    } else if (match[4]) {
      nodes.push(
        <a key={`l${inlineKey++}`} href={match[4]} className="text-cyan underline" target="_blank" rel="noreferrer">
          {match[4]}
        </a>,
      )
    }
    lastIdx = match.index + match[0].length
  }
  if (lastIdx < text.length) {
    nodes.push(<span key={`t${inlineKey++}`}>{text.slice(lastIdx)}</span>)
  }
  return nodes
}

export function renderBody(body: string, onMention?: (username: string) => void) {
  inlineKey = 0
  const parts: React.ReactNode[] = []
  const lines = body.split('\n')
  let inCodeBlock = false
  let codeBlockContent = ''

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        parts.push(
          <pre key={`code-${i}`} className="text-[10px] text-p1 bg-bg3 border border-border2 border-l-2 border-l-p4 p-2 rounded overflow-x-auto my-1 leading-5">
            <code>{codeBlockContent}</code>
          </pre>,
        )
        codeBlockContent = ''
        inCodeBlock = false
      } else {
        inCodeBlock = true
      }
      continue
    }
    if (inCodeBlock) {
      codeBlockContent += (codeBlockContent ? '\n' : '') + line
      continue
    }

    const segments = renderInline(line, onMention)
    if (i > 0) parts.push(<br key={`br-${i}`} />)
    parts.push(...segments)
  }

  if (inCodeBlock && codeBlockContent) {
    parts.push(
      <pre key={`code-end`} className="text-[10px] text-p1 bg-bg3 border border-border2 border-l-2 border-l-p4 p-2 rounded overflow-x-auto my-1 leading-5">
        <code>{codeBlockContent}</code>
      </pre>,
    )
  }

  return parts
}
