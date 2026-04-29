import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../../lib/api-client'
import type { Board, Card } from '@board/shared'

interface MoveCardParams {
  cardId: string
  targetColumnId: string
  position: number
}

export function useMoveCard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ cardId, targetColumnId, position }: MoveCardParams) =>
      apiClient.patch<Card>(`/cards/${cardId}/move`, { targetColumnId, position }),

    onMutate: async ({ cardId, targetColumnId, position }) => {
      await queryClient.cancelQueries({ queryKey: ['board'] })

      const previousData = queryClient.getQueriesData<Board>({ queryKey: ['board'] })

      queryClient.setQueriesData<Board>({ queryKey: ['board'] }, (old) => {
        if (!old) return old

        const newColumns = old.columns.map((col) => ({
          ...col,
          cards: col.cards.filter((c) => c.id !== cardId),
        }))

        const sourceCol = old.columns.find((col) => col.cards.some((c) => c.id === cardId))
        const movedCard = sourceCol?.cards.find((c) => c.id === cardId)
        if (!movedCard) return old

        const targetCol = newColumns.find((col) => col.id === targetColumnId)
        if (!targetCol) return old

        const updatedCard = { ...movedCard, columnId: targetColumnId, position }
        targetCol.cards.splice(position, 0, updatedCard)

        // Recalculate positions
        newColumns.forEach((col) => {
          col.cards.forEach((card, idx) => {
            card.position = idx
          })
        })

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
