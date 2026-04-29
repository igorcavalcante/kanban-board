import type { Card as CardType } from '@board/shared'

interface CardProps {
  card: CardType
}

export function Card({ card }: CardProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
      <h4 className="text-sm font-medium text-gray-900">{card.title}</h4>
      {card.description && (
        <p className="mt-1 text-xs text-gray-500">{card.description}</p>
      )}
    </div>
  )
}
