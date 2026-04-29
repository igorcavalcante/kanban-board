import type { Card } from '@board/shared'
import { createCardSchema, moveCardSchema } from '@board/shared'
import type { CardRepository, ColumnRepository } from '../repositories/interfaces'
import { NotFoundError } from './board.service'

export class ValidationError extends Error {
  public details: Record<string, string[]>

  constructor(message: string, details: Record<string, string[]>) {
    super(message)
    this.name = 'ValidationError'
    this.details = details
  }
}

export class CardService {
  constructor(
    private cardRepository: CardRepository,
    private columnRepository: ColumnRepository,
  ) {}

  create(input: { title: string; description?: string | null; columnId: string }): Card {
    const result = createCardSchema.safeParse(input)
    if (!result.success) {
      const details: Record<string, string[]> = {}
      for (const issue of result.error.issues) {
        const key = issue.path.join('.')
        if (!details[key]) details[key] = []
        details[key].push(issue.message)
      }
      throw new ValidationError('Validation failed', details)
    }

    const column = this.columnRepository.getById(result.data.columnId)
    if (!column) {
      throw new NotFoundError(`Column with id "${result.data.columnId}" not found`)
    }

    if (column.position !== 0) {
      throw new ValidationError('Cards can only be created in the "To Do" column', {
        columnId: ['Cards can only be created in the first column (To Do)'],
      })
    }

    const maxPosition = this.cardRepository.getMaxPosition(result.data.columnId)
    const position = maxPosition + 1

    return this.cardRepository.create({
      id: crypto.randomUUID(),
      columnId: result.data.columnId,
      title: result.data.title,
      description: result.data.description ?? null,
      position,
    })
  }

  move(cardId: string, input: { targetColumnId: string; position: number }): Card {
    const result = moveCardSchema.safeParse(input)
    if (!result.success) {
      const details: Record<string, string[]> = {}
      for (const issue of result.error.issues) {
        const key = issue.path.join('.')
        if (!details[key]) details[key] = []
        details[key].push(issue.message)
      }
      throw new ValidationError('Validation failed', details)
    }

    const card = this.cardRepository.getById(cardId)
    if (!card) {
      throw new NotFoundError(`Card with id "${cardId}" not found`)
    }

    const targetColumn = this.columnRepository.getById(result.data.targetColumnId)
    if (!targetColumn) {
      throw new NotFoundError(`Column with id "${result.data.targetColumnId}" not found`)
    }

    const sourceColumn = this.columnRepository.getById(card.columnId)
    if (!sourceColumn) {
      throw new NotFoundError(`Source column not found`)
    }

    // Same column reorder — no adjacency check needed
    if (card.columnId === result.data.targetColumnId) {
      return this.reorderInColumn(card, result.data.position)
    }

    // Adjacency check: columns must be adjacent (distance of 1)
    const distance = Math.abs(sourceColumn.position - targetColumn.position)
    if (distance !== 1) {
      throw new ValidationError('Cards can only be moved to adjacent columns', {
        targetColumnId: [`Cannot move from "${sourceColumn.name}" to "${targetColumn.name}". Only adjacent columns are allowed.`],
      })
    }

    // Remove from source: shift positions down to fill gap
    const sourceCards = this.cardRepository.listByColumn(card.columnId)
    const sourceUpdates = sourceCards
      .filter((c) => c.id !== card.id && c.position > card.position)
      .map((c) => ({ id: c.id, position: c.position - 1 }))
    if (sourceUpdates.length > 0) {
      this.cardRepository.updatePositions(card.columnId, sourceUpdates)
    }

    // Insert into target: shift positions up to make space
    const targetCards = this.cardRepository.listByColumn(result.data.targetColumnId)
    const targetPosition = Math.min(result.data.position, targetCards.length)
    const targetUpdates = targetCards
      .filter((c) => c.position >= targetPosition)
      .map((c) => ({ id: c.id, position: c.position + 1 }))
    if (targetUpdates.length > 0) {
      this.cardRepository.updatePositions(result.data.targetColumnId, targetUpdates)
    }

    return this.cardRepository.updateColumn(cardId, result.data.targetColumnId, targetPosition)
  }

  delete(cardId: string): void {
    const card = this.cardRepository.getById(cardId)
    if (!card) {
      throw new NotFoundError(`Card with id "${cardId}" not found`)
    }
    this.cardRepository.delete(cardId)
  }

  listByColumn(columnId: string): Card[] {
    return this.cardRepository.listByColumn(columnId)
  }

  private reorderInColumn(card: Card, newPosition: number): Card {
    const cards = this.cardRepository.listByColumn(card.columnId)
    const clampedPosition = Math.min(newPosition, cards.length - 1)

    if (card.position === clampedPosition) {
      return card
    }

    const updates: { id: string; position: number }[] = []

    if (card.position < clampedPosition) {
      // Moving down: shift cards between old and new position up
      for (const c of cards) {
        if (c.id === card.id) continue
        if (c.position > card.position && c.position <= clampedPosition) {
          updates.push({ id: c.id, position: c.position - 1 })
        }
      }
    } else {
      // Moving up: shift cards between new and old position down
      for (const c of cards) {
        if (c.id === card.id) continue
        if (c.position >= clampedPosition && c.position < card.position) {
          updates.push({ id: c.id, position: c.position + 1 })
        }
      }
    }

    updates.push({ id: card.id, position: clampedPosition })
    this.cardRepository.updatePositions(card.columnId, updates)

    return this.cardRepository.getById(card.id)!
  }
}
