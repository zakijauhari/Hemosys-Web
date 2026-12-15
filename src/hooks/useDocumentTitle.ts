import { useEffect } from 'react'

const DESCRIPTION_META = 'meta[name="description"]'
const OG_TITLE_META = 'meta[property="og:title"]'
const OG_DESCRIPTION_META = 'meta[property="og:description"]'

export function useDocumentTitle(title: string, description?: string) {
  useEffect(() => {
    document.title = title
  }, [title])

  useEffect(() => {
    if (!description) return

    const selectors = [
      DESCRIPTION_META,
      OG_TITLE_META,
      OG_DESCRIPTION_META,
    ]
    const elements = selectors.map((selector) =>
      document.head.querySelector<HTMLMetaElement>(selector),
    )
    const previous = elements.map((element) =>
      element?.getAttribute('content'),
    )

    if (elements[0]) elements[0].content = description
    if (elements[1]) elements[1].content = title
    if (elements[2]) elements[2].content = description

    return () => {
      elements.forEach((element, index) => {
        const value = previous[index]
        if (!element || value == null) return
        element.content = value
      })
    }
  }, [title, description])
}
