import { describe, it, expect } from 'vitest'
import { createCardSchema, moveCardSchema } from '../validation/card.schema'
import { createBoardSchema } from '../validation/board.schema'

describe('createCardSchema', () => {
  it('accepts valid card with title and columnId', () => {
    const result = createCardSchema.safeParse({ title: 'My Task', columnId: 'col-1' })
    expect(result.success).toBe(true)
  })

  it('accepts card with description', () => {
    const result = createCardSchema.safeParse({ title: 'My Task', description: 'Details', columnId: 'col-1' })
    expect(result.success).toBe(true)
  })

  it('accepts card with null description', () => {
    const result = createCardSchema.safeParse({ title: 'My Task', description: null, columnId: 'col-1' })
    expect(result.success).toBe(true)
  })

  it('rejects empty title', () => {
    const result = createCardSchema.safeParse({ title: '', columnId: 'col-1' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Title is required')
    }
  })

  it('rejects title exceeding 255 characters', () => {
    const result = createCardSchema.safeParse({ title: 'a'.repeat(256), columnId: 'col-1' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('255')
    }
  })

  it('accepts title with exactly 255 characters', () => {
    const result = createCardSchema.safeParse({ title: 'a'.repeat(255), columnId: 'col-1' })
    expect(result.success).toBe(true)
  })

  it('rejects description exceeding 5000 characters', () => {
    const result = createCardSchema.safeParse({ title: 'Task', description: 'a'.repeat(5001), columnId: 'col-1' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('5000')
    }
  })

  it('rejects empty columnId', () => {
    const result = createCardSchema.safeParse({ title: 'Task', columnId: '' })
    expect(result.success).toBe(false)
  })

  it('rejects missing columnId', () => {
    const result = createCardSchema.safeParse({ title: 'Task' })
    expect(result.success).toBe(false)
  })

  it('rejects missing title', () => {
    const result = createCardSchema.safeParse({ columnId: 'col-1' })
    expect(result.success).toBe(false)
  })
})

describe('createBoardSchema', () => {
  it('accepts valid board name', () => {
    const result = createBoardSchema.safeParse({ name: 'My Board' })
    expect(result.success).toBe(true)
  })

  it('rejects empty name', () => {
    const result = createBoardSchema.safeParse({ name: '' })
    expect(result.success).toBe(false)
  })

  it('rejects name exceeding 100 characters', () => {
    const result = createBoardSchema.safeParse({ name: 'a'.repeat(101) })
    expect(result.success).toBe(false)
  })

  it('accepts name with exactly 100 characters', () => {
    const result = createBoardSchema.safeParse({ name: 'a'.repeat(100) })
    expect(result.success).toBe(true)
  })
})

describe('moveCardSchema', () => {
  it('accepts valid move input', () => {
    const result = moveCardSchema.safeParse({ targetColumnId: 'col-2', position: 0 })
    expect(result.success).toBe(true)
  })

  it('accepts position > 0', () => {
    const result = moveCardSchema.safeParse({ targetColumnId: 'col-2', position: 5 })
    expect(result.success).toBe(true)
  })

  it('rejects empty targetColumnId', () => {
    const result = moveCardSchema.safeParse({ targetColumnId: '', position: 0 })
    expect(result.success).toBe(false)
  })

  it('rejects missing targetColumnId', () => {
    const result = moveCardSchema.safeParse({ position: 0 })
    expect(result.success).toBe(false)
  })

  it('rejects negative position', () => {
    const result = moveCardSchema.safeParse({ targetColumnId: 'col-2', position: -1 })
    expect(result.success).toBe(false)
  })

  it('rejects non-integer position', () => {
    const result = moveCardSchema.safeParse({ targetColumnId: 'col-2', position: 1.5 })
    expect(result.success).toBe(false)
  })

  it('rejects missing position', () => {
    const result = moveCardSchema.safeParse({ targetColumnId: 'col-2' })
    expect(result.success).toBe(false)
  })
})
