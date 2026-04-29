export interface Board {
  id: string
  name: string
  createdAt: string
  columns: Column[]
}

export interface Column {
  id: string
  boardId: string
  name: string
  position: number
  cards: Card[]
}

export interface Card {
  id: string
  columnId: string
  title: string
  description: string | null
  position: number
  createdAt: string
}
