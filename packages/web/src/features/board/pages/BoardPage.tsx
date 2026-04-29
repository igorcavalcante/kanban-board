import { useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { useBoard, useDefaultBoard } from '../hooks'
import { useMoveCard } from '../hooks/useMoveCard'
import { useDeleteCard } from '../hooks/useDeleteCard'
import { DndBoardView } from '../components/dnd'

export function BoardPage() {
  const { id } = useParams<{ id: string }>()
  const defaultBoardQuery = useDefaultBoard()
  const boardId = id || defaultBoardQuery.data?.id
  const boardQuery = useBoard(boardId!)
  const moveCard = useMoveCard()
  const deleteCard = useDeleteCard()

  const query = id ? boardQuery : defaultBoardQuery

  const handleMoveCard = useCallback(
    (cardId: string, targetColumnId: string, position: number) => {
      moveCard.mutate({ cardId, targetColumnId, position })
    },
    [moveCard],
  )

  const handleDeleteCard = useCallback(
    (cardId: string) => {
      deleteCard.mutate(cardId)
    },
    [deleteCard],
  )

  if (query.isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-lg font-groovy font-semibold text-ctp-subtext0 animate-pulse">
          Loading board...
        </div>
      </div>
    )
  }

  if (query.error) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4">
        <p className="text-ctp-red font-groovy font-semibold text-lg">Failed to load board</p>
        <button
          onClick={() => query.refetch()}
          className="groovy-btn bg-ctp-mauve px-6 py-2 text-white font-groovy"
        >
          Retry
        </button>
      </div>
    )
  }

  if (!query.data) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-ctp-overlay1 font-groovy text-lg">Board not found</p>
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col">
      <main className="flex-1 overflow-hidden">
        <DndBoardView board={query.data} onMoveCard={handleMoveCard} onDeleteCard={handleDeleteCard} />
      </main>
    </div>
  )
}
