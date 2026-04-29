import { Router } from 'express'
import type { BoardController } from '../controllers/board.controller'
import type { CardController } from '../controllers/card.controller'
import { asyncHandler } from '../utils/async-handler'

export function createRoutes(boardController: BoardController, cardController: CardController): Router {
  const router = Router()

  router.get('/boards/default', asyncHandler(boardController.getDefault))
  router.get('/boards/:id', asyncHandler(boardController.getById))
  router.post('/boards/:boardId/cards', asyncHandler(cardController.create))
  router.patch('/cards/:id/move', asyncHandler(cardController.move))
  router.delete('/cards/:id', asyncHandler(cardController.delete))
  router.get('/boards/:boardId/columns/:columnId/cards', asyncHandler(cardController.listByColumn))

  return router
}
