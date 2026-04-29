import type { Request, Response } from 'express'
import type { BoardService } from '../services/board.service'

export class BoardController {
  constructor(private boardService: BoardService) {}

  getById = (req: Request, res: Response): void => {
    const board = this.boardService.getById(req.params.id)
    res.json({ data: board })
  }

  getDefault = (_req: Request, res: Response): void => {
    const board = this.boardService.getDefault()
    res.json({ data: board })
  }
}
