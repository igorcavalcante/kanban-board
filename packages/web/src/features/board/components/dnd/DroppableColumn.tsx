import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { Column as ColumnType } from '@board/shared'
import { DraggableCard } from './DraggableCard'

interface DroppableColumnProps {
  column: ColumnType
  allowAddCard?: boolean
  onAddCard?: () => void
  onDeleteCard?: (cardId: string) => void
}

const COLUMN_ACCENTS: Record<number, string> = {
  0: 'from-ctp-peach/10 to-ctp-yellow/5 border-ctp-peach/30',
  1: 'from-ctp-mauve/10 to-ctp-pink/5 border-ctp-mauve/30',
  2: 'from-ctp-green/10 to-ctp-teal/5 border-ctp-green/30',
}

const BADGE_COLORS: Record<number, string> = {
  0: 'bg-ctp-peach/20 text-ctp-peach',
  1: 'bg-ctp-mauve/20 text-ctp-mauve',
  2: 'bg-ctp-green/20 text-ctp-green',
}

export function DroppableColumn({ column, allowAddCard, onAddCard, onDeleteCard }: DroppableColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: 'column', column },
  })

  const cardIds = column.cards.map((c) => c.id)
  const accent = COLUMN_ACCENTS[column.position] || COLUMN_ACCENTS[0]
  const badge = BADGE_COLORS[column.position] || BADGE_COLORS[0]

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col w-80 rounded-groovy-lg p-4 bg-gradient-to-b ${accent} backdrop-blur-md border-2 transition-all duration-300 ${
        isOver ? 'ring-2 ring-ctp-lavender shadow-groovy-hover scale-[1.02]' : 'shadow-groovy'
      }`}
      data-testid={`droppable-column-${column.id}`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-groovy font-bold text-ctp-text text-lg">{column.name}</h3>
        <span className={`text-xs font-groovy font-bold px-2.5 py-1 rounded-full ${badge}`}>
          {column.cards.length}
        </span>
      </div>

      <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-3 min-h-[120px] flex-1">
          {column.cards.map((card) => (
            <DraggableCard key={card.id} card={card} onDelete={onDeleteCard} />
          ))}
        </div>
      </SortableContext>

      {allowAddCard && onAddCard && (
        <button
          onClick={onAddCard}
          className="groovy-btn mt-4 w-full py-2.5 text-sm font-groovy bg-ctp-peach/15 text-ctp-peach hover:bg-ctp-peach/25 hover:text-ctp-rosewater border-2 border-ctp-peach/30"
          data-testid="add-card-button"
        >
          + Add card
        </button>
      )}
    </div>
  )
}
