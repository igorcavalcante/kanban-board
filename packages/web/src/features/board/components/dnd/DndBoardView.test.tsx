import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { DndBoardView } from './DndBoardView'
import type { Board } from '@board/shared'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

const mockBoard: Board = {
  id: 'board-1',
  name: 'Test Board',
  columns: [
    {
      id: 'col-1',
      boardId: 'board-1',
      name: 'To Do',
      position: 0,
      cards: [
        { id: 'card-1', columnId: 'col-1', title: 'First Card', description: 'Desc', position: 0, createdAt: '2024-01-01' },
        { id: 'card-2', columnId: 'col-1', title: 'Second Card', description: null, position: 1, createdAt: '2024-01-01' },
      ],
    },
    {
      id: 'col-2',
      boardId: 'board-1',
      name: 'In Progress',
      position: 1,
      cards: [
        { id: 'card-3', columnId: 'col-2', title: 'Active Card', description: null, position: 0, createdAt: '2024-01-01' },
      ],
    },
    {
      id: 'col-3',
      boardId: 'board-1',
      name: 'Done',
      position: 2,
      cards: [],
    },
  ],
}

function Wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

describe('DndBoardView', () => {
  it('renders all columns', () => {
    render(
      <Wrapper>
        <DndBoardView board={mockBoard} onMoveCard={vi.fn()} onDeleteCard={vi.fn()} />
      </Wrapper>,
    )
    expect(screen.getByText('To Do')).toBeInTheDocument()
    expect(screen.getByText('In Progress')).toBeInTheDocument()
    expect(screen.getByText('Done')).toBeInTheDocument()
  })

  it('renders all cards in their columns', () => {
    render(
      <Wrapper>
        <DndBoardView board={mockBoard} onMoveCard={vi.fn()} onDeleteCard={vi.fn()} />
      </Wrapper>,
    )
    expect(screen.getByText('First Card')).toBeInTheDocument()
    expect(screen.getByText('Second Card')).toBeInTheDocument()
    expect(screen.getByText('Active Card')).toBeInTheDocument()
  })

  it('shows card description when present', () => {
    render(
      <Wrapper>
        <DndBoardView board={mockBoard} onMoveCard={vi.fn()} onDeleteCard={vi.fn()} />
      </Wrapper>,
    )
    expect(screen.getByText('Desc')).toBeInTheDocument()
  })

  it('shows add card button only on To Do column', () => {
    render(
      <Wrapper>
        <DndBoardView board={mockBoard} onMoveCard={vi.fn()} onDeleteCard={vi.fn()} />
      </Wrapper>,
    )
    const addButtons = screen.getAllByTestId('add-card-button')
    expect(addButtons).toHaveLength(1)
  })

  it('displays board title', () => {
    render(
      <Wrapper>
        <DndBoardView board={mockBoard} onMoveCard={vi.fn()} onDeleteCard={vi.fn()} />
      </Wrapper>,
    )
    expect(screen.getByText('Kanban Board')).toBeInTheDocument()
  })

  it('shows card counts per column', () => {
    render(
      <Wrapper>
        <DndBoardView board={mockBoard} onMoveCard={vi.fn()} onDeleteCard={vi.fn()} />
      </Wrapper>,
    )
    expect(screen.getByText('2')).toBeInTheDocument() // To Do
    expect(screen.getByText('1')).toBeInTheDocument() // In Progress
    expect(screen.getByText('0')).toBeInTheDocument() // Done
  })

  it('shows delete button on cards', () => {
    render(
      <Wrapper>
        <DndBoardView board={mockBoard} onMoveCard={vi.fn()} onDeleteCard={vi.fn()} />
      </Wrapper>,
    )
    expect(screen.getByTestId('delete-card-card-1')).toBeInTheDocument()
  })

  it('shows confirmation dialog when delete is clicked', () => {
    render(
      <Wrapper>
        <DndBoardView board={mockBoard} onMoveCard={vi.fn()} onDeleteCard={vi.fn()} />
      </Wrapper>,
    )
    fireEvent.click(screen.getByTestId('delete-card-card-1'))
    expect(screen.getByText('Delete this card?')).toBeInTheDocument()
    expect(screen.getByTestId('confirm-delete-card-1')).toBeInTheDocument()
    expect(screen.getByTestId('cancel-delete-card-1')).toBeInTheDocument()
  })

  it('calls onDeleteCard when deletion is confirmed', () => {
    const onDelete = vi.fn()
    render(
      <Wrapper>
        <DndBoardView board={mockBoard} onMoveCard={vi.fn()} onDeleteCard={onDelete} />
      </Wrapper>,
    )
    fireEvent.click(screen.getByTestId('delete-card-card-1'))
    fireEvent.click(screen.getByTestId('confirm-delete-card-1'))
    expect(onDelete).toHaveBeenCalledWith('card-1')
  })

  it('dismisses confirmation when cancel is clicked', () => {
    render(
      <Wrapper>
        <DndBoardView board={mockBoard} onMoveCard={vi.fn()} onDeleteCard={vi.fn()} />
      </Wrapper>,
    )
    fireEvent.click(screen.getByTestId('delete-card-card-1'))
    fireEvent.click(screen.getByTestId('cancel-delete-card-1'))
    expect(screen.queryByText('Delete this card?')).not.toBeInTheDocument()
  })
})
