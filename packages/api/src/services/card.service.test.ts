import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CardService, ValidationError } from '../services/card.service'
import { NotFoundError } from '../services/board.service'
import type { CardRepository, ColumnRepository } from '../repositories/interfaces'
import type { Card, Column } from '@board/shared'

const mockColumn: Column = {
  id: 'col-1',
  boardId: 'board-1',
  name: 'To Do',
  position: 0,
  cards: [],
}

const mockCard: Card = {
  id: 'card-1',
  columnId: 'col-1',
  title: 'Test Card',
  description: null,
  position: 0,
  createdAt: '2024-01-01T00:00:00',
}

describe('CardService', () => {
  let cardRepo: CardRepository
  let columnRepo: ColumnRepository
  let cardService: CardService

  beforeEach(() => {
    cardRepo = {
      create: vi.fn().mockReturnValue(mockCard),
      listByColumn: vi.fn().mockReturnValue([]),
      getById: vi.fn(),
      getMaxPosition: vi.fn().mockReturnValue(-1),
      updateColumn: vi.fn(),
      updatePositions: vi.fn(),
      delete: vi.fn(),
    }
    columnRepo = {
      listByBoard: vi.fn(),
      getById: vi.fn().mockReturnValue(mockColumn),
    }
    cardService = new CardService(cardRepo, columnRepo)
  })

  describe('create', () => {
    it('creates a card with valid input', () => {
      const result = cardService.create({ title: 'New Card', columnId: 'col-1' })
      expect(result).toEqual(mockCard)
      expect(columnRepo.getById).toHaveBeenCalledWith('col-1')
      expect(cardRepo.getMaxPosition).toHaveBeenCalledWith('col-1')
      expect(cardRepo.create).toHaveBeenCalledWith(expect.objectContaining({
        columnId: 'col-1',
        title: 'New Card',
        description: null,
        position: 0,
      }))
    })

    it('creates card at correct position when column has existing cards', () => {
      vi.mocked(cardRepo.getMaxPosition).mockReturnValue(2)
      cardService.create({ title: 'New Card', columnId: 'col-1' })
      expect(cardRepo.create).toHaveBeenCalledWith(expect.objectContaining({ position: 3 }))
    })

    it('throws ValidationError for empty title', () => {
      expect(() => cardService.create({ title: '', columnId: 'col-1' })).toThrow(ValidationError)
    })

    it('throws ValidationError for title exceeding 255 chars', () => {
      expect(() => cardService.create({ title: 'a'.repeat(256), columnId: 'col-1' })).toThrow(ValidationError)
    })

    it('throws ValidationError for missing columnId', () => {
      expect(() => cardService.create({ title: 'Card', columnId: '' })).toThrow(ValidationError)
    })

    it('throws NotFoundError when column does not exist', () => {
      vi.mocked(columnRepo.getById).mockReturnValue(null)
      expect(() => cardService.create({ title: 'Card', columnId: 'non-existent' })).toThrow(NotFoundError)
    })

    it('passes description to repository', () => {
      cardService.create({ title: 'Card', description: 'Details', columnId: 'col-1' })
      expect(cardRepo.create).toHaveBeenCalledWith(expect.objectContaining({ description: 'Details' }))
    })

    it('sets null description when not provided', () => {
      cardService.create({ title: 'Card', columnId: 'col-1' })
      expect(cardRepo.create).toHaveBeenCalledWith(expect.objectContaining({ description: null }))
    })

    it('throws ValidationError when column is not To Do (position !== 0)', () => {
      const nonTodoColumn = { ...mockColumn, id: 'col-2', name: 'In Progress', position: 1 }
      vi.mocked(columnRepo.getById).mockReturnValue(nonTodoColumn)
      expect(() => cardService.create({ title: 'Card', columnId: 'col-2' })).toThrow(ValidationError)
    })

    it('allows creation in To Do column (position === 0)', () => {
      const result = cardService.create({ title: 'Card', columnId: 'col-1' })
      expect(result).toEqual(mockCard)
    })
  })

  describe('listByColumn', () => {
    it('delegates to card repository', () => {
      cardService.listByColumn('col-1')
      expect(cardRepo.listByColumn).toHaveBeenCalledWith('col-1')
    })
  })

  describe('delete', () => {
    it('deletes existing card successfully', () => {
      vi.mocked(cardRepo.getById).mockReturnValue(mockCard)
      vi.mocked(cardRepo.delete).mockReturnValue(true)

      expect(() => cardService.delete('card-1')).not.toThrow()
      expect(cardRepo.getById).toHaveBeenCalledWith('card-1')
      expect(cardRepo.delete).toHaveBeenCalledWith('card-1')
    })

    it('throws NotFoundError for non-existent card', () => {
      vi.mocked(cardRepo.getById).mockReturnValue(null)

      expect(() => cardService.delete('non-existent')).toThrow(NotFoundError)
      expect(cardRepo.delete).not.toHaveBeenCalled()
    })
  })

  describe('move', () => {
    const inProgressColumn: Column = { id: 'col-2', boardId: 'board-1', name: 'In Progress', position: 1, cards: [] }
    const doneColumn: Column = { id: 'col-3', boardId: 'board-1', name: 'Done', position: 2, cards: [] }

    beforeEach(() => {
      vi.mocked(cardRepo.getById).mockReturnValue(mockCard)
      vi.mocked(cardRepo.listByColumn).mockReturnValue([])
      vi.mocked(cardRepo.updateColumn).mockReturnValue({ ...mockCard, columnId: 'col-2', position: 0 })
      vi.mocked(cardRepo.updatePositions).mockReturnValue(undefined)
    })

    it('moves card to adjacent column', () => {
      vi.mocked(columnRepo.getById).mockImplementation((id) => {
        if (id === 'col-1') return mockColumn
        if (id === 'col-2') return inProgressColumn
        return null
      })

      const result = cardService.move('card-1', { targetColumnId: 'col-2', position: 0 })
      expect(result.columnId).toBe('col-2')
      expect(cardRepo.updateColumn).toHaveBeenCalledWith('card-1', 'col-2', 0)
    })

    it('throws ValidationError for non-adjacent column (To Do → Done)', () => {
      vi.mocked(columnRepo.getById).mockImplementation((id) => {
        if (id === 'col-1') return mockColumn
        if (id === 'col-3') return doneColumn
        return null
      })

      expect(() => cardService.move('card-1', { targetColumnId: 'col-3', position: 0 }))
        .toThrow(ValidationError)
    })

    it('allows move from In Progress to Done (adjacent)', () => {
      const cardInProgress = { ...mockCard, columnId: 'col-2' }
      vi.mocked(cardRepo.getById).mockReturnValue(cardInProgress)
      vi.mocked(cardRepo.updateColumn).mockReturnValue({ ...cardInProgress, columnId: 'col-3', position: 0 })
      vi.mocked(columnRepo.getById).mockImplementation((id) => {
        if (id === 'col-2') return inProgressColumn
        if (id === 'col-3') return doneColumn
        return null
      })

      const result = cardService.move('card-1', { targetColumnId: 'col-3', position: 0 })
      expect(result.columnId).toBe('col-3')
    })

    it('allows same-column reorder without adjacency check', () => {
      const cardAtPos0 = { ...mockCard, position: 0 }
      const cardAtPos1 = { ...mockCard, id: 'card-2', position: 1 }
      vi.mocked(cardRepo.getById).mockReturnValue(cardAtPos0)
      vi.mocked(cardRepo.listByColumn).mockReturnValue([cardAtPos0, cardAtPos1])
      vi.mocked(columnRepo.getById).mockReturnValue(mockColumn)

      cardService.move('card-1', { targetColumnId: 'col-1', position: 1 })
      expect(cardRepo.updatePositions).toHaveBeenCalled()
    })

    it('throws NotFoundError for non-existent card', () => {
      vi.mocked(cardRepo.getById).mockReturnValue(null)
      expect(() => cardService.move('non-existent', { targetColumnId: 'col-2', position: 0 }))
        .toThrow(NotFoundError)
    })

    it('throws NotFoundError for non-existent target column', () => {
      vi.mocked(columnRepo.getById).mockImplementation((id) => {
        if (id === 'col-1') return mockColumn
        return null
      })
      expect(() => cardService.move('card-1', { targetColumnId: 'non-existent', position: 0 }))
        .toThrow(NotFoundError)
    })

    it('throws ValidationError for negative position', () => {
      expect(() => cardService.move('card-1', { targetColumnId: 'col-2', position: -1 }))
        .toThrow(ValidationError)
    })

    it('allows backward move to adjacent column (In Progress → To Do)', () => {
      const cardInProgress = { ...mockCard, columnId: 'col-2' }
      vi.mocked(cardRepo.getById).mockReturnValue(cardInProgress)
      vi.mocked(cardRepo.updateColumn).mockReturnValue({ ...cardInProgress, columnId: 'col-1', position: 0 })
      vi.mocked(columnRepo.getById).mockImplementation((id) => {
        if (id === 'col-1') return mockColumn
        if (id === 'col-2') return inProgressColumn
        return null
      })

      const result = cardService.move('card-1', { targetColumnId: 'col-1', position: 0 })
      expect(result.columnId).toBe('col-1')
    })
  })
})
