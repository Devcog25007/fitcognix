import { Fragment, type ReactNode } from 'react'

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>
    if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
    return <Fragment key={i}>{part.replace(/(^|\s)\*([^*\s][^*]*)\*/g, '$1$2')}</Fragment>
  })
}

/** Renders the small subset of markdown that chat models tend to return. */
export function Rich({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let list: string[] = []
  let ordered = false
  const flush = () => {
    if (!list.length) return
    const items = list.map((l, i) => <li key={i}>{inline(l)}</li>)
    blocks.push(ordered ? <ol key={blocks.length} className="rich-list">{items}</ol> : <ul key={blocks.length} className="rich-list">{items}</ul>)
    list = []
  }
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd()
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line)
    const num = /^\s*\d+[.)]\s+(.*)$/.exec(line)
    if (bullet || num) {
      if (list.length && ordered !== !!num) flush()
      ordered = !!num
      list.push((bullet ?? num)![1])
      continue
    }
    flush()
    if (!line.trim()) continue
    if (/^-{3,}$/.test(line.trim())) continue
    const h = /^#{1,4}\s+(.*)$/.exec(line)
    if (h) blocks.push(<div key={blocks.length} className="rich-h">{inline(h[1].replace(/\*\*/g, ''))}</div>)
    else blocks.push(<p key={blocks.length} className="rich-p">{inline(line)}</p>)
  }
  flush()
  return <div className="rich">{blocks}</div>
}
