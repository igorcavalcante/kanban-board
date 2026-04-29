import type Database from 'better-sqlite3'
import type { Card } from '@board/shared'
import type { CardRepository } from './interfaces'

interface CardRow {
  id: string
  column_id: string
  title: string
  description: string | null
  position: number
  created_at: string
}

export class SqliteCardRepository implements CardRepository {
  constructor(private db: Database.Database) {}

  create(card: { id: string; columnId: string; title: string; description: string | null; position: number }): Card {
    this.db.prepare(
      'INSERT INTO cards (id, column_id, title, description, position) VALUES (?, ?, ?, ?, ?)'
    ).run(card.id, card.columnId, card.title, card.description, card.position)

    return this.getById(card.id)!
  }

  listByColumn(columnId: string): Card[] {
    const rows = this.db.prepare(
      'SELECT * FROM cards WHERE column_id = ? ORDER BY position'
    ).all(columnId) as CardRow[]

    return rows.map(this.mapRow)
  }

  getById(id: string): Card | null {
    const row = this.db.prepare('SELECT * FROM cards WHERE id = ?').get(id) as CardRow | undefined
    if (!row) return null
    return this.mapRow(row)
  }

  getMaxPosition(columnId: string): number {
    const result = this.db.prepare(
      'SELECT COALESCE(MAX(position), -1) as max_pos FROM cards WHERE column_id = ?'
    ).get(columnId) as { max_pos: number }
    return result.max_pos
  }

  updateColumn(cardId: string, columnId: string, position: number): Card {
    this.db.prepare(
      'UPDATE cards SET column_id = ?, position = ? WHERE id = ?'
    ).run(columnId, position, cardId)

    return this.getById(cardId)!
  }

  updatePositions(columnId: string, updates: { id: string; position: number }[]): void {
    const stmt = this.db.prepare('UPDATE cards SET position = ? WHERE id = ? AND column_id = ?')
    const updateAll = this.db.transaction(() => {
      for (const { id, position } of updates) {
        stmt.run(position, id, columnId)
      }
    })
    updateAll()
  }

  delete(id: string): boolean {
    const card = this.getById(id)
    if (!card) return false

    this.db.prepare('DELETE FROM cards WHERE id = ?').run(id)

    this.db.prepare(
      'UPDATE cards SET position = position - 1 WHERE column_id = ? AND position > ?'
    ).run(card.columnId, card.position)

    return true
  }

  private mapRow(row: CardRow): Card {
    return {
      id: row.id,
      columnId: row.column_id,
      title: row.title,
      description: row.description,
      position: row.position,
      createdAt: row.created_at,
    }
  }
}
