import type Database from 'better-sqlite3'
import type { Board, Column } from '@board/shared'
import type { BoardRepository, ColumnRepository } from './interfaces'

interface BoardRow {
  id: string
  name: string
  created_at: string
}

interface ColumnRow {
  id: string
  board_id: string
  name: string
  position: number
}

interface CardRow {
  id: string
  column_id: string
  title: string
  description: string | null
  position: number
  created_at: string
}

export class SqliteBoardRepository implements BoardRepository {
  constructor(private db: Database.Database) {}

  getById(id: string): Board | null {
    const board = this.db.prepare('SELECT * FROM boards WHERE id = ?').get(id) as BoardRow | undefined
    if (!board) return null

    const columns = this.db.prepare(
      'SELECT * FROM columns WHERE board_id = ? ORDER BY position'
    ).all(id) as ColumnRow[]

    const columnsWithCards: Column[] = columns.map((col) => {
      const cards = this.db.prepare(
        'SELECT * FROM cards WHERE column_id = ? ORDER BY position'
      ).all(col.id) as CardRow[]

      return {
        id: col.id,
        boardId: col.board_id,
        name: col.name,
        position: col.position,
        cards: cards.map((card) => ({
          id: card.id,
          columnId: card.column_id,
          title: card.title,
          description: card.description,
          position: card.position,
          createdAt: card.created_at,
        })),
      }
    })

    return {
      id: board.id,
      name: board.name,
      createdAt: board.created_at,
      columns: columnsWithCards,
    }
  }

  create(name: string): Board {
    const id = crypto.randomUUID()
    this.db.prepare('INSERT INTO boards (id, name) VALUES (?, ?)').run(id, name)
    return this.getById(id)!
  }

  getDefault(): Board | null {
    const board = this.db.prepare('SELECT * FROM boards ORDER BY created_at LIMIT 1').get() as BoardRow | undefined
    if (!board) return null
    return this.getById(board.id)
  }
}

export class SqliteColumnRepository implements ColumnRepository {
  constructor(private db: Database.Database) {}

  listByBoard(boardId: string): Column[] {
    const columns = this.db.prepare(
      'SELECT * FROM columns WHERE board_id = ? ORDER BY position'
    ).all(boardId) as ColumnRow[]

    return columns.map((col) => {
      const cards = this.db.prepare(
        'SELECT * FROM cards WHERE column_id = ? ORDER BY position'
      ).all(col.id) as CardRow[]

      return {
        id: col.id,
        boardId: col.board_id,
        name: col.name,
        position: col.position,
        cards: cards.map((card) => ({
          id: card.id,
          columnId: card.column_id,
          title: card.title,
          description: card.description,
          position: card.position,
          createdAt: card.created_at,
        })),
      }
    })
  }

  getById(id: string): Column | null {
    const col = this.db.prepare('SELECT * FROM columns WHERE id = ?').get(id) as ColumnRow | undefined
    if (!col) return null

    const cards = this.db.prepare(
      'SELECT * FROM cards WHERE column_id = ? ORDER BY position'
    ).all(col.id) as CardRow[]

    return {
      id: col.id,
      boardId: col.board_id,
      name: col.name,
      position: col.position,
      cards: cards.map((card) => ({
        id: card.id,
        columnId: card.column_id,
        title: card.title,
        description: card.description,
        position: card.position,
        createdAt: card.created_at,
      })),
    }
  }
}
