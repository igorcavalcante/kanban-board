import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { useDefaultBoard } from './useBoard'
import type { Board } from '@board/shared'
import type { ReactNode } from 'react'

const mockBoard: Board = {
  id: 'board-1',
  name: 'My Board',
  createdAt: '2024-01-01',
  columns: [
    { id: 'col-1', boardId: 'board-1', name: 'To Do', position: 0, cards: [] },
    { id: 'col-2', boardId: 'board-1', name: 'In Progress', position: 1, cards: [] },
    { id: 'col-3', boardId: 'board-1', name: 'Done', position: 2, cards: [] },
  ],
}

const server = setupServer(
  http.get('/api/boards/default', () => {
    return HttpResponse.json({ data: mockBoard })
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

describe('useDefaultBoard', () => {
  it('fetches and returns the default board', async () => {
    const { result } = renderHook(() => useDefaultBoard(), { wrapper: createWrapper() })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data?.name).toBe('My Board')
    expect(result.current.data?.columns).toHaveLength(3)
  })

  it('returns error state when API fails', async () => {
    server.use(
      http.get('/api/boards/default', () => {
        return HttpResponse.json({ error: 'Not Found', message: 'No boards' }, { status: 404 })
      }),
    )

    const { result } = renderHook(() => useDefaultBoard(), { wrapper: createWrapper() })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
