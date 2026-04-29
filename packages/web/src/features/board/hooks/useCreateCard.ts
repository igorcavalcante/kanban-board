import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Card } from '@board/shared'
import { apiClient } from '../../../lib/api-client'

interface CreateCardInput {
  boardId: string
  title: string
  description?: string | null
  columnId: string
}

export function useCreateCard() {
  const queryClient = useQueryClient()

  return useMutation<Card, Error, CreateCardInput>({
    mutationFn: ({ boardId, title, description, columnId }) =>
      apiClient.post<Card>(`/boards/${boardId}/cards`, { title, description, columnId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['board'] })
    },
  })
}
