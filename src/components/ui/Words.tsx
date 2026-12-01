import { Fragment, type CSSProperties } from 'react'

/**
 * Splits a heading into words for the reveal. `start` continues the stagger when a heading is set in several parts.
 * Text between asterisks (`Twoje *zasady*`) is the accent, set in italic as on the client's reference. A marker may sit
 * inside a word, since short words are joined to the next one by a non-breaking space (`i *ubezpieczenia*`).
 */
export function Words({ text, start = 0 }: { text: string; start?: number }) {
  const words = text.split(' ')
  let accent = false
  return (
    <>
      {words.map((raw, i) => {
        // Pieces of this word, each upright or italic.
        const parts: { text: string; em: boolean }[] = []
        for (const piece of raw.split(/(\*)/)) {
          if (piece === '*') accent = !accent
          else if (piece) parts.push({ text: piece, em: accent })
        }
        return (
          <Fragment key={i}>
            <span className="w">
              <span className="w__i" style={{ '--i': start + i } as CSSProperties}>
                {parts.map((p, j) => (p.em ? <em key={j} className="w-em">{p.text}</em> : <Fragment key={j}>{p.text}</Fragment>))}
              </span>
            </span>
            {i < words.length - 1 && ' '}
          </Fragment>
        )
      })}
    </>
  )
}
