import { z } from 'zod'

export const createCardSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title must be 255 characters or less'),
  description: z.string().max(5000, 'Description must be 5000 characters or less').nullable().optional(),
  columnId: z.string().min(1, 'Column ID is required'),
})

export type CreateCardInput = z.infer<typeof createCardSchema>

export const moveCardSchema = z.object({
  targetColumnId: z.string().min(1, 'Target column ID is required'),
  position: z.number().int('Position must be an integer').min(0, 'Position must be non-negative'),
})

export type MoveCardInput = z.infer<typeof moveCardSchema>
