import type { Board } from '@board/shared'
import type { BoardRepository } from '../repositories/interfaces'

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NotFoundError'
  }
}

export class BoardService {
  constructor(private boardRepository: BoardRepository) {}

  getById(id: string): Board {
    const board = this.boardRepository.getById(id)
    if (!board) {
      throw new NotFoundError(`Board with id "${id}" not found`)
    }
    return board
  }

  getDefault(): Board {
    const board = this.boardRepository.getDefault()
    if (!board) {
      throw new NotFoundError('No boards exist')
    }
    return board
  }
}
