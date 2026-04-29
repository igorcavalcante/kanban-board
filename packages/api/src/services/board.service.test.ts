import { describe, it, expect, vi, beforeEach } from 'vitest'
import { BoardService, NotFoundError } from '../services/board.service'
import type { BoardRepository } from '../repositories/interfaces'
import type { Board } from '@board/shared'

const mockBoard: Board = {
  id: 'board-1',
  name: 'Test Board',
  createdAt: '2024-01-01T00:00:00',
  columns: [
    { id: 'col-1', boardId: 'board-1', name: 'To Do', position: 0, cards: [] },
    { id: 'col-2', boardId: 'board-1', name: 'In Progress', position: 1, cards: [] },
    { id: 'col-3', boardId: 'board-1', name: 'Done', position: 2, cards: [] },
  ],
}

describe('BoardService', () => {
  let boardRepo: BoardRepository
  let boardService: BoardService

  beforeEach(() => {
    boardRepo = {
      getById: vi.fn(),
      create: vi.fn(),
      getDefault: vi.fn(),
    }
    boardService = new BoardService(boardRepo)
  })

  describe('getById', () => {
    it('returns board when found', () => {
      vi.mocked(boardRepo.getById).mockReturnValue(mockBoard)
      const result = boardService.getById('board-1')
      expect(result).toEqual(mockBoard)
      expect(boardRepo.getById).toHaveBeenCalledWith('board-1')
    })

    it('throws NotFoundError when board does not exist', () => {
      vi.mocked(boardRepo.getById).mockReturnValue(null)
      expect(() => boardService.getById('non-existent')).toThrow(NotFoundError)
      expect(() => boardService.getById('non-existent')).toThrow('Board with id "non-existent" not found')
    })
  })

  describe('getDefault', () => {
    it('returns default board when it exists', () => {
      vi.mocked(boardRepo.getDefault).mockReturnValue(mockBoard)
      const result = boardService.getDefault()
      expect(result).toEqual(mockBoard)
    })

    it('throws NotFoundError when no boards exist', () => {
      vi.mocked(boardRepo.getDefault).mockReturnValue(null)
      expect(() => boardService.getDefault()).toThrow(NotFoundError)
      expect(() => boardService.getDefault()).toThrow('No boards exist')
    })
  })
})
