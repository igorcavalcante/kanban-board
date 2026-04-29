import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { useDeleteCard } from './useDeleteCard'
import type { Board } from '@board/shared'
import type { ReactNode } from 'react'

const server = setupServer(
  http.delete('/api/cards/:id', () => {
    return new HttpResponse(null, { status: 204 })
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

describe('useDeleteCard', () => {
  it('deletes a card successfully', async () => {
    const { result } = renderHook(() => useDeleteCard(), { wrapper: createWrapper() })

    act(() => {
      result.current.mutate('card-1')
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it('handles delete error', async () => {
    server.use(
      http.delete('/api/cards/:id', () => {
        return HttpResponse.json({ message: 'Not found' }, { status: 404 })
      }),
    )

    const { result } = renderHook(() => useDeleteCard(), { wrapper: createWrapper() })

    act(() => {
      result.current.mutate('non-existent')
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('performs optimistic removal from board cache', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    const boardData: Board = {
      id: 'board-1',
      name: 'Test Board',
      columns: [
        {
          id: 'col-1', boardId: 'board-1', name: 'To Do', position: 0,
          cards: [
            { id: 'card-1', columnId: 'col-1', title: 'Card 1', description: null, position: 0, createdAt: '2024-01-01' },
            { id: 'card-2', columnId: 'col-1', title: 'Card 2', description: null, position: 1, createdAt: '2024-01-01' },
          ],
        },
      ],
    }

    queryClient.setQueryData(['board', 'default'], boardData)

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    const { result } = renderHook(() => useDeleteCard(), { wrapper })

    act(() => {
      result.current.mutate('card-1')
    })

    await waitFor(() => {
      const cached = queryClient.getQueryData<Board>(['board', 'default'])
      expect(cached?.columns[0].cards).toHaveLength(1)
      expect(cached?.columns[0].cards[0].id).toBe('card-2')
      expect(cached?.columns[0].cards[0].position).toBe(0)
    })
  })
})
