import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../../lib/api-client'
import type { Board } from '@board/shared'

export function useDeleteCard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (cardId: string) =>
      apiClient.del<void>(`/cards/${cardId}`),

    onMutate: async (cardId) => {
      await queryClient.cancelQueries({ queryKey: ['board'] })

      const previousData = queryClient.getQueriesData<Board>({ queryKey: ['board'] })

      queryClient.setQueriesData<Board>({ queryKey: ['board'] }, (old) => {
        if (!old) return old

        const newColumns = old.columns.map((col) => ({
          ...col,
          cards: col.cards
            .filter((c) => c.id !== cardId)
            .map((card, idx) => ({ ...card, position: idx })),
        }))

        return { ...old, columns: newColumns }
      })

      return { previousData }
    },

    onError: (_err, _vars, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data)
        })
      }
    },
  })
}
