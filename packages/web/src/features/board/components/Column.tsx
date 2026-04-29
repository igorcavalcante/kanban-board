import { useState } from 'react'
import type { Column as ColumnType } from '@board/shared'
import { Card } from './Card'
import { CreateCardForm } from './CreateCardForm'

interface ColumnProps {
  column: ColumnType
  boardId: string
  allowAddCard?: boolean
}

export function Column({ column, boardId, allowAddCard = false }: ColumnProps) {
  const [isAdding, setIsAdding] = useState(false)

  return (
    <div className="flex w-72 flex-shrink-0 flex-col rounded-lg bg-gray-100 p-3">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">{column.name}</h3>
        <span className="text-xs text-gray-400">{column.cards.length}</span>
      </div>

      <div className="flex flex-1 flex-col gap-2 overflow-y-auto">
        {column.cards.length === 0 && !isAdding && (
          <p className="text-center text-xs text-gray-400">No cards yet</p>
        )}
        {column.cards.map((card) => (
          <Card key={card.id} card={card} />
        ))}
        {isAdding && (
          <CreateCardForm
            boardId={boardId}
            columnId={column.id}
            onClose={() => setIsAdding(false)}
          />
        )}
      </div>

      {!isAdding && allowAddCard && (
        <button
          onClick={() => setIsAdding(true)}
          className="mt-3 w-full rounded py-1 text-sm text-gray-500 hover:bg-gray-200"
        >
          + Add card
        </button>
      )}
    </div>
  )
}
