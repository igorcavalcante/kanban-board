import { useQuery } from '@tanstack/react-query'
import type { Board } from '@board/shared'
import { apiClient } from '../../../lib/api-client'

export function useBoard(boardId: string) {
  return useQuery<Board>({
    queryKey: ['board', boardId],
    queryFn: () => apiClient.get<Board>(`/boards/${boardId}`),
  })
}

export function useDefaultBoard() {
  return useQuery<Board>({
    queryKey: ['board', 'default'],
    queryFn: () => apiClient.get<Board>('/boards/default'),
  })
}
