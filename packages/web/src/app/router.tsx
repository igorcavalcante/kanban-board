import { createBrowserRouter, Navigate } from 'react-router-dom'
import { BoardPage } from '../features/board/pages/BoardPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/boards/default" replace />,
  },
  {
    path: '/boards/:id',
    element: <BoardPage />,
  },
])
