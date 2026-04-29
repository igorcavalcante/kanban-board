import type { Board, Column } from '@board/shared'

export interface BoardRepository {
  getById(id: string): Board | null
  create(name: string): Board
  getDefault(): Board | null
}

export interface ColumnRepository {
  listByBoard(boardId: string): Column[]
  getById(id: string): Column | null
}
