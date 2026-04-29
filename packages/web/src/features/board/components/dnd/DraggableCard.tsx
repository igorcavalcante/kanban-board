import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Card as CardType } from '@board/shared'

interface DraggableCardProps {
  card: CardType
  onDelete?: (cardId: string) => void
}

export function DraggableCard({ card, onDelete }: DraggableCardProps) {
  const [showConfirm, setShowConfirm] = useState(false)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { type: 'card', card },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    setShowConfirm(true)
  }

  const handleConfirm = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    onDelete?.(card.id)
    setShowConfirm(false)
  }

  const handleCancel = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    setShowConfirm(false)
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="groovy-card p-4 cursor-grab active:cursor-grabbing group relative"
      data-testid={`draggable-card-${card.id}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h4 className="font-groovy font-bold text-sm text-ctp-text">{card.title}</h4>
          {card.description && (
            <p className="mt-1.5 text-xs text-ctp-subtext0 font-groovy">{card.description}</p>
          )}
        </div>
        <button
          onClick={handleDeleteClick}
          onPointerDown={(e) => e.stopPropagation()}
          className="opacity-0 group-hover:opacity-100 p-1 rounded-full text-ctp-overlay0 hover:text-ctp-red hover:bg-ctp-red/10 transition-all shrink-0"
          data-testid={`delete-card-${card.id}`}
          aria-label="Delete card"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
        </button>
      </div>

      {showConfirm && (
        <div
          className="mt-3 pt-3 border-t border-ctp-surface1"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <p className="text-xs font-groovy text-ctp-subtext1 mb-2">Delete this card?</p>
          <div className="flex gap-2">
            <button
              onClick={handleConfirm}
              className="groovy-btn px-3 py-1 text-xs bg-ctp-red text-white"
              data-testid={`confirm-delete-${card.id}`}
            >
              Delete
            </button>
            <button
              onClick={handleCancel}
              className="groovy-btn px-3 py-1 text-xs bg-ctp-surface1 text-ctp-subtext0"
              data-testid={`cancel-delete-${card.id}`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
