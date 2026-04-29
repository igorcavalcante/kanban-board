import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { SqliteBoardRepository, SqliteColumnRepository } from '../repositories/board.repository'
import { SqliteCardRepository } from '../repositories/card.repository'
import { runMigrations, seedDefaultBoard } from '../database/connection'

describe('SqliteBoardRepository', () => {
  let db: Database.Database
  let boardRepo: SqliteBoardRepository

  beforeEach(() => {
    db = new Database(':memory:')
    db.pragma('foreign_keys = ON')
    runMigrations(db)
    boardRepo = new SqliteBoardRepository(db)
  })

  afterEach(() => {
    db.close()
  })

  it('creates a board and retrieves it by id', () => {
    const board = boardRepo.create('Test Board')
    expect(board.name).toBe('Test Board')
    expect(board.id).toBeDefined()
    expect(board.columns).toEqual([])

    const found = boardRepo.getById(board.id)
    expect(found).toEqual(board)
  })

  it('returns null for non-existent board', () => {
    const found = boardRepo.getById('non-existent')
    expect(found).toBeNull()
  })

  it('getDefault returns the first board created', () => {
    seedDefaultBoard(db)
    const board = boardRepo.getDefault()
    expect(board).not.toBeNull()
    expect(board!.name).toBe('My Board')
    expect(board!.columns).toHaveLength(3)
    expect(board!.columns[0].name).toBe('To Do')
    expect(board!.columns[1].name).toBe('In Progress')
    expect(board!.columns[2].name).toBe('Done')
  })

  it('getDefault returns null when no boards exist', () => {
    const board = boardRepo.getDefault()
    expect(board).toBeNull()
  })

  it('returns board with columns and cards nested', () => {
    seedDefaultBoard(db)
    const board = boardRepo.getDefault()!
    const columnId = board.columns[0].id

    db.prepare('INSERT INTO cards (id, column_id, title, description, position) VALUES (?, ?, ?, ?, ?)')
      .run('card-1', columnId, 'Test Card', 'Description', 0)

    const updated = boardRepo.getById(board.id)!
    expect(updated.columns[0].cards).toHaveLength(1)
    expect(updated.columns[0].cards[0].title).toBe('Test Card')
  })
})

describe('SqliteColumnRepository', () => {
  let db: Database.Database
  let columnRepo: SqliteColumnRepository

  beforeEach(() => {
    db = new Database(':memory:')
    db.pragma('foreign_keys = ON')
    runMigrations(db)
    seedDefaultBoard(db)
    columnRepo = new SqliteColumnRepository(db)
  })

  afterEach(() => {
    db.close()
  })

  it('lists columns by board', () => {
    const boardId = (db.prepare('SELECT id FROM boards LIMIT 1').get() as { id: string }).id
    const columns = columnRepo.listByBoard(boardId)
    expect(columns).toHaveLength(3)
    expect(columns[0].name).toBe('To Do')
    expect(columns[0].position).toBe(0)
  })

  it('getById returns column with cards', () => {
    const col = db.prepare('SELECT id FROM columns LIMIT 1').get() as { id: string }
    const column = columnRepo.getById(col.id)
    expect(column).not.toBeNull()
    expect(column!.cards).toEqual([])
  })

  it('returns null for non-existent column', () => {
    const column = columnRepo.getById('non-existent')
    expect(column).toBeNull()
  })
})
