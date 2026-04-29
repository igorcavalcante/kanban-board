import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { useCreateCard } from './useCreateCard'
import type { Card } from '@board/shared'
import type { ReactNode } from 'react'

const mockCard: Card = {
  id: 'card-1',
  columnId: 'col-1',
  title: 'New Card',
  description: null,
  position: 0,
  createdAt: '2024-01-01',
}

const server = setupServer(
  http.post('/api/boards/:boardId/cards', async ({ request }) => {
    const body = await request.json() as { title: string }
    return HttpResponse.json({ data: { ...mockCard, title: body.title } }, { status: 201 })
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

describe('useCreateCard', () => {
  it('creates a card successfully', async () => {
    const { result } = renderHook(() => useCreateCard(), { wrapper: createWrapper() })

    act(() => {
      result.current.mutate({ boardId: 'board-1', title: 'Test Card', columnId: 'col-1' })
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.title).toBe('Test Card')
  })

  it('handles API error', async () => {
    server.use(
      http.post('/api/boards/:boardId/cards', () => {
        return HttpResponse.json(
          { error: 'Validation Error', message: 'Title is required', details: {} },
          { status: 400 },
        )
      }),
    )

    const { result } = renderHook(() => useCreateCard(), { wrapper: createWrapper() })

    act(() => {
      result.current.mutate({ boardId: 'board-1', title: '', columnId: 'col-1' })
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
