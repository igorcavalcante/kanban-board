import type { Request, Response } from 'express'
import type { CardService } from '../services/card.service'

export class CardController {
  constructor(private cardService: CardService) {}

  create = (req: Request, res: Response): void => {
    const { title, description, columnId } = req.body
    const card = this.cardService.create({ title, description, columnId })
    res.status(201).json({ data: card })
  }

  move = (req: Request, res: Response): void => {
    const { targetColumnId, position } = req.body
    const card = this.cardService.move(req.params.id, { targetColumnId, position })
    res.json({ data: card })
  }

  delete = (req: Request, res: Response): void => {
    this.cardService.delete(req.params.id)
    res.status(204).send()
  }

  listByColumn = (req: Request, res: Response): void => {
    const cards = this.cardService.listByColumn(req.params.columnId)
    res.json({ data: cards })
  }
}
