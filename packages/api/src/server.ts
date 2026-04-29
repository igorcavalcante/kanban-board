import express from 'express'
import cors from 'cors'
import { getDatabase } from './database/connection'
import { SqliteBoardRepository, SqliteColumnRepository } from './repositories/board.repository'
import { SqliteCardRepository } from './repositories/card.repository'
import { BoardService } from './services/board.service'
import { CardService } from './services/card.service'
import { BoardController } from './controllers/board.controller'
import { CardController } from './controllers/card.controller'
import { createRoutes } from './routes'
import { errorHandler } from './middleware/error-handler'

export function createApp() {
  const db = getDatabase()

  const boardRepository = new SqliteBoardRepository(db)
  const columnRepository = new SqliteColumnRepository(db)
  const cardRepository = new SqliteCardRepository(db)

  const boardService = new BoardService(boardRepository)
  const cardService = new CardService(cardRepository, columnRepository)

  const boardController = new BoardController(boardService)
  const cardController = new CardController(cardService)

  const app = express()
  app.use(cors())
  app.use(express.json())
  app.use('/api', createRoutes(boardController, cardController))
  app.use(errorHandler)

  return app
}

const PORT = process.env.PORT || 3001

const app = createApp()
app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`)
})
