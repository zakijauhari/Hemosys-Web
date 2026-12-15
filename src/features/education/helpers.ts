import {
  educationArticles,
  educationCategories,
  educationReferences,
} from './content'
import type {
  EducationArticle,
  EducationBlock,
  EducationCategoryId,
  EducationReference,
} from './types'

const WORDS_PER_MINUTE = 200

function blockText(block: EducationBlock): string {
  switch (block.type) {
    case 'heading':
    case 'paragraph':
      return block.text
    case 'list':
      return block.items.join(' ')
    case 'callout':
      return `${block.title} ${block.text}`
    case 'faq':
      return block.items
        .map((item) => `${item.question} ${item.answer}`)
        .join(' ')
  }
}

export function getReadingMinutes(article: EducationArticle): number {
  const text = article.blocks.map(blockText).join(' ')
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE))
}

export function getArticleBySlug(
  slug: string | undefined,
): EducationArticle | undefined {
  if (!slug) return undefined
  return educationArticles.find((article) => article.slug === slug)
}

export function getCategoryLabel(id: EducationCategoryId): string {
  return educationCategories.find((category) => category.id === id)?.label ?? id
}

export function getArticleReferences(
  article: EducationArticle,
): EducationReference[] {
  return article.referenceIds.map((id) => educationReferences[id])
}

export function getRelatedArticles(
  article: EducationArticle,
  limit = 2,
): EducationArticle[] {
  const sameCategory = educationArticles.filter(
    (item) => item.slug !== article.slug && item.category === article.category,
  )
  const others = educationArticles.filter(
    (item) => item.slug !== article.slug && item.category !== article.category,
  )
  return [...sameCategory, ...others].slice(0, limit)
}
