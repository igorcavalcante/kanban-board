import type { Request, Response, NextFunction } from 'express'
import { NotFoundError } from '../services/board.service'
import { ValidationError } from '../services/card.service'

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof NotFoundError) {
    res.status(404).json({ error: 'Not Found', message: err.message })
    return
  }

  if (err instanceof ValidationError) {
    res.status(400).json({ error: 'Validation Error', message: err.message, details: err.details })
    return
  }

  console.error('Unhandled error:', err)
  res.status(500).json({ error: 'Internal Server Error', message: 'An unexpected error occurred' })
}
