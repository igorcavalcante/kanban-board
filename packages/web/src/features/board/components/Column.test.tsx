import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Column } from './Column'
import type { Column as ColumnType } from '@board/shared'
import type { ReactNode } from 'react'

const mockColumn: ColumnType = {
  id: 'col-1',
  boardId: 'board-1',
  name: 'To Do',
  position: 0,
  cards: [
    { id: 'card-1', columnId: 'col-1', title: 'First Card', description: null, position: 0, createdAt: '2024-01-01' },
  ],
}

function Wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('Column', () => {
  it('renders column name and card count', () => {
    render(<Column column={mockColumn} boardId="board-1" allowAddCard />, { wrapper: Wrapper })
    expect(screen.getByText('To Do')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
  })

  it('renders cards in the column', () => {
    render(<Column column={mockColumn} boardId="board-1" allowAddCard />, { wrapper: Wrapper })
    expect(screen.getByText('First Card')).toBeInTheDocument()
  })

  it('shows empty state when no cards', () => {
    const emptyColumn = { ...mockColumn, cards: [] }
    render(<Column column={emptyColumn} boardId="board-1" allowAddCard />, { wrapper: Wrapper })
    expect(screen.getByText('No cards yet')).toBeInTheDocument()
  })

  it('shows create card form when clicking Add card', async () => {
    const user = userEvent.setup()
    render(<Column column={mockColumn} boardId="board-1" allowAddCard />, { wrapper: Wrapper })

    await user.click(screen.getByText('+ Add card'))
    expect(screen.getByPlaceholderText('Card title')).toBeInTheDocument()
  })

  it('does NOT show Add card button when allowAddCard is false', () => {
    render(<Column column={mockColumn} boardId="board-1" allowAddCard={false} />, { wrapper: Wrapper })
    expect(screen.queryByText('+ Add card')).not.toBeInTheDocument()
  })

  it('does NOT show Add card button by default', () => {
    render(<Column column={mockColumn} boardId="board-1" />, { wrapper: Wrapper })
    expect(screen.queryByText('+ Add card')).not.toBeInTheDocument()
  })
})
