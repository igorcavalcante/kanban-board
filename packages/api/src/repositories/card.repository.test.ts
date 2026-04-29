import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { SqliteCardRepository } from '../repositories/card.repository'
import { runMigrations, seedDefaultBoard } from '../database/connection'

describe('SqliteCardRepository', () => {
  let db: Database.Database
  let cardRepo: SqliteCardRepository
  let columnId: string

  beforeEach(() => {
    db = new Database(':memory:')
    db.pragma('foreign_keys = ON')
    runMigrations(db)
    seedDefaultBoard(db)
    cardRepo = new SqliteCardRepository(db)
    columnId = (db.prepare('SELECT id FROM columns LIMIT 1').get() as { id: string }).id
  })

  afterEach(() => {
    db.close()
  })

  it('creates a card and retrieves it', () => {
    const card = cardRepo.create({
      id: 'card-1',
      columnId,
      title: 'Test Card',
      description: 'Test Description',
      position: 0,
    })

    expect(card.id).toBe('card-1')
    expect(card.title).toBe('Test Card')
    expect(card.description).toBe('Test Description')
    expect(card.position).toBe(0)
    expect(card.columnId).toBe(columnId)
    expect(card.createdAt).toBeDefined()
  })

  it('creates a card with null description', () => {
    const card = cardRepo.create({
      id: 'card-1',
      columnId,
      title: 'No Desc',
      description: null,
      position: 0,
    })
    expect(card.description).toBeNull()
  })

  it('lists cards by column ordered by position', () => {
    cardRepo.create({ id: 'card-1', columnId, title: 'First', description: null, position: 0 })
    cardRepo.create({ id: 'card-2', columnId, title: 'Second', description: null, position: 1 })
    cardRepo.create({ id: 'card-3', columnId, title: 'Third', description: null, position: 2 })

    const cards = cardRepo.listByColumn(columnId)
    expect(cards).toHaveLength(3)
    expect(cards[0].title).toBe('First')
    expect(cards[1].title).toBe('Second')
    expect(cards[2].title).toBe('Third')
  })

  it('getById returns null for non-existent card', () => {
    const card = cardRepo.getById('non-existent')
    expect(card).toBeNull()
  })

  it('getMaxPosition returns -1 for empty column', () => {
    const maxPos = cardRepo.getMaxPosition(columnId)
    expect(maxPos).toBe(-1)
  })

  it('getMaxPosition returns highest position', () => {
    cardRepo.create({ id: 'card-1', columnId, title: 'First', description: null, position: 0 })
    cardRepo.create({ id: 'card-2', columnId, title: 'Second', description: null, position: 1 })

    const maxPos = cardRepo.getMaxPosition(columnId)
    expect(maxPos).toBe(1)
  })

  it('updateColumn moves card to another column', () => {
    cardRepo.create({ id: 'card-1', columnId, title: 'Card', description: null, position: 0 })
    const otherColumnId = (db.prepare("SELECT id FROM columns WHERE position = 1").get() as { id: string }).id

    const updated = cardRepo.updateColumn('card-1', otherColumnId, 0)
    expect(updated.columnId).toBe(otherColumnId)
    expect(updated.position).toBe(0)
  })

  it('delete removes existing card and returns true', () => {
    cardRepo.create({ id: 'card-1', columnId, title: 'Card', description: null, position: 0 })
    const result = cardRepo.delete('card-1')
    expect(result).toBe(true)
    expect(cardRepo.getById('card-1')).toBeNull()
  })

  it('delete returns false for non-existent card', () => {
    const result = cardRepo.delete('non-existent')
    expect(result).toBe(false)
  })

  it('delete shifts positions of remaining cards', () => {
    cardRepo.create({ id: 'card-1', columnId, title: 'First', description: null, position: 0 })
    cardRepo.create({ id: 'card-2', columnId, title: 'Second', description: null, position: 1 })
    cardRepo.create({ id: 'card-3', columnId, title: 'Third', description: null, position: 2 })

    cardRepo.delete('card-1')

    const cards = cardRepo.listByColumn(columnId)
    expect(cards).toHaveLength(2)
    expect(cards[0].id).toBe('card-2')
    expect(cards[0].position).toBe(0)
    expect(cards[1].id).toBe('card-3')
    expect(cards[1].position).toBe(1)
  })

  it('updatePositions reorders cards in a column', () => {
    cardRepo.create({ id: 'card-1', columnId, title: 'First', description: null, position: 0 })
    cardRepo.create({ id: 'card-2', columnId, title: 'Second', description: null, position: 1 })
    cardRepo.create({ id: 'card-3', columnId, title: 'Third', description: null, position: 2 })

    cardRepo.updatePositions(columnId, [
      { id: 'card-3', position: 0 },
      { id: 'card-1', position: 1 },
      { id: 'card-2', position: 2 },
    ])

    const cards = cardRepo.listByColumn(columnId)
    expect(cards[0].id).toBe('card-3')
    expect(cards[1].id).toBe('card-1')
    expect(cards[2].id).toBe('card-2')
  })
})
