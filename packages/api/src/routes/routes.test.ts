import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import request from 'supertest'
import express from 'express'
import Database from 'better-sqlite3'
import { SqliteBoardRepository, SqliteColumnRepository } from '../repositories/board.repository'
import { SqliteCardRepository } from '../repositories/card.repository'
import { BoardService } from '../services/board.service'
import { CardService } from '../services/card.service'
import { BoardController } from '../controllers/board.controller'
import { CardController } from '../controllers/card.controller'
import { createRoutes } from '../routes'
import { errorHandler } from '../middleware/error-handler'
import { runMigrations, seedDefaultBoard } from '../database/connection'

function createTestApp() {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  runMigrations(db)
  seedDefaultBoard(db)

  const boardRepo = new SqliteBoardRepository(db)
  const columnRepo = new SqliteColumnRepository(db)
  const cardRepo = new SqliteCardRepository(db)

  const boardService = new BoardService(boardRepo)
  const cardService = new CardService(cardRepo, columnRepo)

  const boardController = new BoardController(boardService)
  const cardController = new CardController(cardService)

  const app = express()
  app.use(express.json())
  app.use('/api', createRoutes(boardController, cardController))
  app.use(errorHandler)

  return { app, db }
}

describe('API Routes', () => {
  let app: express.Express
  let db: Database.Database

  beforeEach(() => {
    const test = createTestApp()
    app = test.app
    db = test.db
  })

  afterEach(() => {
    db.close()
  })

  describe('GET /api/boards/default', () => {
    it('returns the default board with columns', async () => {
      const res = await request(app).get('/api/boards/default')
      expect(res.status).toBe(200)
      expect(res.body.data.name).toBe('My Board')
      expect(res.body.data.columns).toHaveLength(3)
      expect(res.body.data.columns[0].name).toBe('To Do')
      expect(res.body.data.columns[1].name).toBe('In Progress')
      expect(res.body.data.columns[2].name).toBe('Done')
    })
  })

  describe('GET /api/boards/:id', () => {
    it('returns board by id', async () => {
      const boardId = (db.prepare('SELECT id FROM boards LIMIT 1').get() as { id: string }).id
      const res = await request(app).get(`/api/boards/${boardId}`)
      expect(res.status).toBe(200)
      expect(res.body.data.id).toBe(boardId)
    })

    it('returns 404 for non-existent board', async () => {
      const res = await request(app).get('/api/boards/non-existent')
      expect(res.status).toBe(404)
      expect(res.body.error).toBe('Not Found')
    })
  })

  describe('POST /api/boards/:boardId/cards', () => {
    let boardId: string
    let columnId: string

    beforeEach(() => {
      boardId = (db.prepare('SELECT id FROM boards LIMIT 1').get() as { id: string }).id
      columnId = (db.prepare("SELECT id FROM columns WHERE position = 0 LIMIT 1").get() as { id: string }).id
    })

    it('creates a card with valid data', async () => {
      const res = await request(app)
        .post(`/api/boards/${boardId}/cards`)
        .send({ title: 'New Card', description: 'Test', columnId })

      expect(res.status).toBe(201)
      expect(res.body.data.title).toBe('New Card')
      expect(res.body.data.description).toBe('Test')
      expect(res.body.data.columnId).toBe(columnId)
      expect(res.body.data.id).toBeDefined()
    })

    it('creates card without description', async () => {
      const res = await request(app)
        .post(`/api/boards/${boardId}/cards`)
        .send({ title: 'No Desc', columnId })

      expect(res.status).toBe(201)
      expect(res.body.data.description).toBeNull()
    })

    it('returns 400 for empty title', async () => {
      const res = await request(app)
        .post(`/api/boards/${boardId}/cards`)
        .send({ title: '', columnId })

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Validation Error')
    })

    it('returns 400 for missing title', async () => {
      const res = await request(app)
        .post(`/api/boards/${boardId}/cards`)
        .send({ columnId })

      expect(res.status).toBe(400)
    })

    it('returns 404 for non-existent column', async () => {
      const res = await request(app)
        .post(`/api/boards/${boardId}/cards`)
        .send({ title: 'Card', columnId: 'non-existent' })

      expect(res.status).toBe(404)
    })

    it('assigns sequential positions', async () => {
      await request(app).post(`/api/boards/${boardId}/cards`).send({ title: 'First', columnId })
      await request(app).post(`/api/boards/${boardId}/cards`).send({ title: 'Second', columnId })
      const res = await request(app).post(`/api/boards/${boardId}/cards`).send({ title: 'Third', columnId })

      expect(res.body.data.position).toBe(2)
    })

    it('persists cards (visible in GET board)', async () => {
      await request(app).post(`/api/boards/${boardId}/cards`).send({ title: 'Persisted', columnId })

      const board = await request(app).get(`/api/boards/${boardId}`)
      const column = board.body.data.columns.find((c: { id: string }) => c.id === columnId)
      expect(column.cards).toHaveLength(1)
      expect(column.cards[0].title).toBe('Persisted')
    })

    it('returns 400 when creating card in non-ToDo column', async () => {
      const inProgressColumn = (db.prepare(
        "SELECT id FROM columns WHERE name = 'In Progress'"
      ).get() as { id: string }).id

      const res = await request(app)
        .post(`/api/boards/${boardId}/cards`)
        .send({ title: 'Card', columnId: inProgressColumn })

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Validation Error')
      expect(res.body.message).toContain('To Do')
    })
  })

  describe('DELETE /api/cards/:id', () => {
    let boardId: string
    let columnId: string

    beforeEach(() => {
      boardId = (db.prepare('SELECT id FROM boards LIMIT 1').get() as { id: string }).id
      columnId = (db.prepare("SELECT id FROM columns WHERE position = 0 LIMIT 1").get() as { id: string }).id
    })

    function createCard(title: string) {
      return request(app).post(`/api/boards/${boardId}/cards`).send({ title, columnId })
    }

    it('deletes existing card and returns 204', async () => {
      const created = await createCard('To Delete')
      const cardId = created.body.data.id

      const res = await request(app).delete(`/api/cards/${cardId}`)
      expect(res.status).toBe(204)
    })

    it('returns 404 for non-existent card', async () => {
      const res = await request(app).delete('/api/cards/non-existent')
      expect(res.status).toBe(404)
    })

    it('recalculates positions after deletion', async () => {
      await createCard('First')
      const second = await createCard('Second')
      await createCard('Third')

      await request(app).delete(`/api/cards/${second.body.data.id}`)

      const boardRes = await request(app).get(`/api/boards/${boardId}`)
      const col = boardRes.body.data.columns.find((c: { id: string }) => c.id === columnId)

      expect(col.cards).toHaveLength(2)
      expect(col.cards[0].title).toBe('First')
      expect(col.cards[0].position).toBe(0)
      expect(col.cards[1].title).toBe('Third')
      expect(col.cards[1].position).toBe(1)
    })

    it('deleted card no longer appears in GET board response', async () => {
      const created = await createCard('Gone')
      const cardId = created.body.data.id

      await request(app).delete(`/api/cards/${cardId}`)

      const boardRes = await request(app).get(`/api/boards/${boardId}`)
      const col = boardRes.body.data.columns.find((c: { id: string }) => c.id === columnId)
      expect(col.cards).toHaveLength(0)
    })
  })

  describe('PATCH /api/cards/:id/move', () => {
    let todoColumnId: string
    let inProgressColumnId: string
    let doneColumnId: string

    beforeEach(() => {
      todoColumnId = (db.prepare("SELECT id FROM columns WHERE position = 0").get() as { id: string }).id
      inProgressColumnId = (db.prepare("SELECT id FROM columns WHERE position = 1").get() as { id: string }).id
      doneColumnId = (db.prepare("SELECT id FROM columns WHERE position = 2").get() as { id: string }).id
    })

    function createCard(columnId: string, title: string) {
      const boardId = (db.prepare('SELECT id FROM boards LIMIT 1').get() as { id: string }).id
      return request(app).post(`/api/boards/${boardId}/cards`).send({ title, columnId })
    }

    it('moves card to adjacent column', async () => {
      const created = await createCard(todoColumnId, 'Move Me')
      const cardId = created.body.data.id

      const res = await request(app)
        .patch(`/api/cards/${cardId}/move`)
        .send({ targetColumnId: inProgressColumnId, position: 0 })

      expect(res.status).toBe(200)
      expect(res.body.data.columnId).toBe(inProgressColumnId)
      expect(res.body.data.position).toBe(0)
    })

    it('rejects non-adjacent move (To Do → Done)', async () => {
      const created = await createCard(todoColumnId, 'Non Adjacent')
      const cardId = created.body.data.id

      const res = await request(app)
        .patch(`/api/cards/${cardId}/move`)
        .send({ targetColumnId: doneColumnId, position: 0 })

      expect(res.status).toBe(400)
      expect(res.body.message).toContain('adjacent')
    })

    it('allows backward move (In Progress → To Do)', async () => {
      const created = await createCard(todoColumnId, 'Backtrack')
      const cardId = created.body.data.id

      // Move forward to In Progress
      await request(app)
        .patch(`/api/cards/${cardId}/move`)
        .send({ targetColumnId: inProgressColumnId, position: 0 })

      // Move backward to To Do (should work now)
      const res = await request(app)
        .patch(`/api/cards/${cardId}/move`)
        .send({ targetColumnId: todoColumnId, position: 0 })

      expect(res.status).toBe(200)
      expect(res.body.data.columnId).toBe(todoColumnId)
    })

    it('reorders cards within same column', async () => {
      await createCard(todoColumnId, 'First')
      const second = await createCard(todoColumnId, 'Second')
      const secondId = second.body.data.id

      const res = await request(app)
        .patch(`/api/cards/${secondId}/move`)
        .send({ targetColumnId: todoColumnId, position: 0 })

      expect(res.status).toBe(200)
      expect(res.body.data.position).toBe(0)
    })

    it('returns 404 for non-existent card', async () => {
      const res = await request(app)
        .patch('/api/cards/non-existent/move')
        .send({ targetColumnId: inProgressColumnId, position: 0 })

      expect(res.status).toBe(404)
    })

    it('returns 400 for invalid payload (missing position)', async () => {
      const created = await createCard(todoColumnId, 'Invalid')
      const cardId = created.body.data.id

      const res = await request(app)
        .patch(`/api/cards/${cardId}/move`)
        .send({ targetColumnId: inProgressColumnId })

      expect(res.status).toBe(400)
    })

    it('maintains position integrity after move', async () => {
      const card1 = await createCard(todoColumnId, 'Card 1')
      const card2 = await createCard(todoColumnId, 'Card 2')
      const card3 = await createCard(todoColumnId, 'Card 3')

      // Move card2 (pos 1) to In Progress
      await request(app)
        .patch(`/api/cards/${card2.body.data.id}/move`)
        .send({ targetColumnId: inProgressColumnId, position: 0 })

      // Verify card3 shifted down in To Do
      const boardId = (db.prepare('SELECT id FROM boards LIMIT 1').get() as { id: string }).id
      const boardRes = await request(app).get(`/api/boards/${boardId}`)
      const todoCol = boardRes.body.data.columns.find((c: { position: number }) => c.position === 0)

      expect(todoCol.cards).toHaveLength(2)
      expect(todoCol.cards[0].title).toBe('Card 1')
      expect(todoCol.cards[0].position).toBe(0)
      expect(todoCol.cards[1].title).toBe('Card 3')
      expect(todoCol.cards[1].position).toBe(1)
    })
  })
})
