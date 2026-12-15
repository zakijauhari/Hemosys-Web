import { cx } from '../../lib/cx'
import type { EducationBlock } from './types'

const calloutTones = {
  info: 'border-brand-100 bg-brand-50',
  warning: 'border-amber-200 bg-amber-50',
} as const

interface ArticleContentProps {
  blocks: EducationBlock[]
}

export function ArticleContent({ blocks }: ArticleContentProps) {
  return (
    <div className="space-y-5">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading':
            return (
              <h2
                key={index}
                className="pt-3 text-xl font-extrabold tracking-tight text-ink sm:text-2xl"
              >
                {block.text}
              </h2>
            )
          case 'paragraph':
            return (
              <p
                key={index}
                className="text-[15px] leading-relaxed text-muted sm:text-base"
              >
                {block.text}
              </p>
            )
          case 'list': {
            const ListTag = block.ordered ? 'ol' : 'ul'
            return (
              <ListTag
                key={index}
                className={cx(
                  'space-y-2 pl-5 text-[15px] leading-relaxed text-muted marker:text-brand-600 sm:text-base',
                  block.ordered ? 'list-decimal' : 'list-disc',
                )}
              >
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ListTag>
            )
          }
          case 'callout':
            return (
              <aside
                key={index}
                className={cx(
                  'rounded-2xl border p-4 sm:p-5',
                  calloutTones[block.tone],
                )}
              >
                <p className="text-sm font-bold text-ink">{block.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {block.text}
                </p>
              </aside>
            )
          case 'faq':
            return (
              <div key={index} className="space-y-3 pt-2">
                {block.items.map((item) => (
                  <details
                    key={item.question}
                    className="group rounded-2xl border border-line bg-surface-muted/70 px-4 py-3"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                      {item.question}
                      <span
                        aria-hidden="true"
                        className="text-lg leading-none text-brand-700 transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            )
        }
      })}
    </div>
  )
}
