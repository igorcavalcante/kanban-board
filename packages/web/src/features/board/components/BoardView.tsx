import type { Board } from '@board/shared'
import { Column } from './Column'

interface BoardViewProps {
  board: Board
}

export function BoardView({ board }: BoardViewProps) {
  return (
    <div className="flex h-full gap-4 overflow-x-auto p-6">
      {board.columns.map((column) => (
        <Column key={column.id} column={column} boardId={board.id} allowAddCard={column.position === 0} />
      ))}
    </div>
  )
}
