import { useState, useCallback } from 'react'
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { Board, Card } from '@board/shared'
import { DroppableColumn } from './DroppableColumn'
import { CreateCardForm } from '../CreateCardForm'

interface DndBoardViewProps {
  board: Board
  onMoveCard: (cardId: string, targetColumnId: string, position: number) => void
  onDeleteCard: (cardId: string) => void
}

export function DndBoardView({ board, onMoveCard, onDeleteCard }: DndBoardViewProps) {
  const [activeCard, setActiveCard] = useState<Card | null>(null)
  const [showForm, setShowForm] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event
    const card = active.data.current?.card as Card | undefined
    if (card) setActiveCard(card)
  }, [])

  const handleDragOver = useCallback((_event: DragOverEvent) => {
    // Visual feedback handled by DroppableColumn's isOver
  }, [])

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveCard(null)
      const { active, over } = event
      if (!over) return

      const cardId = active.id as string
      const overData = over.data.current

      let targetColumnId: string
      let position: number

      if (overData?.type === 'card') {
        // Dropped on another card — place at that card's position
        const overCard = overData.card as Card
        targetColumnId = overCard.columnId
        position = overCard.position
      } else if (overData?.type === 'column') {
        // Dropped on empty column area
        targetColumnId = over.id as string
        const col = board.columns.find((c) => c.id === targetColumnId)
        position = col?.cards.length ?? 0
      } else {
        return
      }

      // Verify adjacency on frontend
      const sourceCard = board.columns
        .flatMap((c) => c.cards)
        .find((c) => c.id === cardId)
      if (!sourceCard) return

      const sourceColumn = board.columns.find((c) => c.id === sourceCard.columnId)
      const targetColumn = board.columns.find((c) => c.id === targetColumnId)
      if (!sourceColumn || !targetColumn) return

      // Skip if same position in same column
      if (sourceCard.columnId === targetColumnId && sourceCard.position === position) return

      // Adjacency check: can only move to adjacent columns (distance of 1)
      if (sourceCard.columnId !== targetColumnId) {
        const distance = Math.abs(sourceColumn.position - targetColumn.position)
        if (distance !== 1) return
      }

      onMoveCard(cardId, targetColumnId, position)
    },
    [board, onMoveCard],
  )

  const todoColumn = board.columns.find((c) => c.position === 0)

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-groovy font-bold groovy-gradient-text">
          Kanban Board
        </h1>
        <span className="text-ctp-subtext0 font-groovy text-sm">
          Drag cards between adjacent columns
        </span>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-6 overflow-x-auto pb-4">
          {board.columns.map((column) => (
            <DroppableColumn
              key={column.id}
              column={column}
              allowAddCard={column.position === 0}
              onAddCard={() => setShowForm(true)}
              onDeleteCard={onDeleteCard}
            />
          ))}
        </div>

        <DragOverlay>
          {activeCard && (
            <div className="groovy-overlay p-4 w-80">
              <h4 className="font-groovy font-bold text-sm text-ctp-text">{activeCard.title}</h4>
              {activeCard.description && (
                <p className="mt-1 text-xs text-ctp-subtext0 font-groovy">{activeCard.description}</p>
              )}
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {showForm && todoColumn && (
        <div className="fixed inset-0 bg-ctp-crust/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="w-full max-w-md">
            <CreateCardForm
              boardId={board.id}
              columnId={todoColumn.id}
              onClose={() => setShowForm(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
