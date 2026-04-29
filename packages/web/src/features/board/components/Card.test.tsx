import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Card } from './Card'
import type { Card as CardType } from '@board/shared'

const mockCard: CardType = {
  id: 'card-1',
  columnId: 'col-1',
  title: 'Test Card',
  description: 'A description',
  position: 0,
  createdAt: '2024-01-01',
}

describe('Card', () => {
  it('renders card title', () => {
    render(<Card card={mockCard} />)
    expect(screen.getByText('Test Card')).toBeInTheDocument()
  })

  it('renders card description when present', () => {
    render(<Card card={mockCard} />)
    expect(screen.getByText('A description')).toBeInTheDocument()
  })

  it('does not render description when null', () => {
    render(<Card card={{ ...mockCard, description: null }} />)
    expect(screen.queryByText('A description')).not.toBeInTheDocument()
  })
})
