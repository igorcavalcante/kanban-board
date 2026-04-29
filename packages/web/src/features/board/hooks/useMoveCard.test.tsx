import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { useMoveCard } from './useMoveCard'
import type { Board, Card } from '@board/shared'
import type { ReactNode } from 'react'

const movedCard: Card = {
  id: 'card-1',
  columnId: 'col-2',
  title: 'Moved Card',
  description: null,
  position: 0,
  createdAt: '2024-01-01',
}

const server = setupServer(
  http.patch('/api/cards/:id/move', () => {
    return HttpResponse.json({ data: movedCard })
  }),
)

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('useMoveCard', () => {
  it('moves a card successfully', async () => {
    const { result } = renderHook(() => useMoveCard(), { wrapper: createWrapper() })

    act(() => {
      result.current.mutate({ cardId: 'card-1', targetColumnId: 'col-2', position: 0 })
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.columnId).toBe('col-2')
  })

  it('handles move error', async () => {
    server.use(
      http.patch('/api/cards/:id/move', () => {
        return HttpResponse.json({ message: 'Non-adjacent column' }, { status: 400 })
      }),
    )

    const { result } = renderHook(() => useMoveCard(), { wrapper: createWrapper() })

    act(() => {
      result.current.mutate({ cardId: 'card-1', targetColumnId: 'col-3', position: 0 })
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('performs optimistic update on board cache', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    const boardData: Board = {
      id: 'board-1',
      name: 'Test Board',
      columns: [
        { id: 'col-1', boardId: 'board-1', name: 'To Do', position: 0, cards: [{ id: 'card-1', columnId: 'col-1', title: 'Card', description: null, position: 0, createdAt: '2024-01-01' }] },
        { id: 'col-2', boardId: 'board-1', name: 'In Progress', position: 1, cards: [] },
      ],
    }

    queryClient.setQueryData(['board', 'default'], boardData)

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    const { result } = renderHook(() => useMoveCard(), { wrapper })

    act(() => {
      result.current.mutate({ cardId: 'card-1', targetColumnId: 'col-2', position: 0 })
    })

    // Check optimistic update happened immediately
    await waitFor(() => {
      const cachedBoard = queryClient.getQueryData<Board>(['board', 'default'])
      expect(cachedBoard?.columns[0].cards).toHaveLength(0)
      expect(cachedBoard?.columns[1].cards).toHaveLength(1)
      expect(cachedBoard?.columns[1].cards[0].id).toBe('card-1')
    })
  })
})
