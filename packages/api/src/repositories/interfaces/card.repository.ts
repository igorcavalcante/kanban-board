import type { Card } from '@board/shared'

export interface CardRepository {
  create(card: { id: string; columnId: string; title: string; description: string | null; position: number }): Card
  listByColumn(columnId: string): Card[]
  getById(id: string): Card | null
  getMaxPosition(columnId: string): number
  updateColumn(cardId: string, columnId: string, position: number): Card
  updatePositions(columnId: string, updates: { id: string; position: number }[]): void
  delete(id: string): boolean
}
