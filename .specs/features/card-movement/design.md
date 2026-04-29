# Card Movement Design

**Spec**: `.specs/features/card-movement/spec.md`
**Status**: Draft

---

## Architecture Overview

O drag-and-drop usa `@dnd-kit` (biblioteca React mais moderna para DnD) com sensores de pointer e teclado. O backend expõe um endpoint PATCH para mover cards, validando adjacência de colunas. O frontend faz optimistic update no cache do TanStack Query com rollback em caso de erro.

```
User Drag → DndContext (dnd-kit) → onDragEnd handler
    ↓
Validate adjacency (client-side)
    ↓ (valid)
Optimistic cache update → PATCH /api/cards/:id/move → CardService.move()
    ↓                                                       ↓
UI updates instantly                              Validate adjacency (server)
    ↓                                                       ↓
onSettled: invalidate board query              Update card.column_id + positions
    ↓ (error)                                               ↓
Rollback cache to snapshot                      Return updated card
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
|-----------|----------|------------|
| Card component | `packages/web/src/features/board/components/Card.tsx` | Wrap with draggable behavior |
| Column component | `packages/web/src/features/board/components/Column.tsx` | Add droppable zone |
| CardService | `packages/api/src/services/card.service.ts` | Add `move()` method |
| CardRepository | `packages/api/src/repositories/card.repository.ts` | Add `updateColumn()` and `updatePositions()` |
| ColumnRepository | `packages/api/src/repositories/interfaces/board.repository.ts` | Use `getById()` for adjacency check |
| asyncHandler | `packages/api/src/utils/async-handler.ts` | Wrap new route |
| apiClient | `packages/web/src/lib/api-client.ts` | Add `patch()` method |

### Integration Points

| System | Integration Method |
|--------|-------------------|
| Existing board query | Invalidate `['board']` after move (same pattern as createCard) |
| Existing error handler | NotFoundError and ValidationError already handled |
| Existing card/column types | Add `MoveCardInput` to shared schemas |

---

## Components

### DndBoardView (Frontend)

- **Purpose**: Wrap the board with DndContext, handle drag start/end events, manage drag overlay
- **Location**: `packages/web/src/features/board/components/DndBoardView.tsx`
- **Interfaces**:
  - Props: `{ board: Board }`
  - Handles: `onDragStart`, `onDragEnd`, `onDragOver`
- **Dependencies**: `@dnd-kit/core`, `@dnd-kit/sortable`
- **Reuses**: Replaces current `BoardView` usage, delegates to existing `Column` and `Card`

### DraggableCard (Frontend)

- **Purpose**: Wrap Card component with `useSortable` for drag behavior
- **Location**: `packages/web/src/features/board/components/DraggableCard.tsx`
- **Interfaces**:
  - Props: `{ card: Card, isDragDisabled?: boolean }`
- **Dependencies**: `@dnd-kit/sortable`
- **Reuses**: Renders existing `Card` component inside

### DroppableColumn (Frontend)

- **Purpose**: Wrap Column as a droppable target with visual feedback for valid/invalid drops
- **Location**: `packages/web/src/features/board/components/DroppableColumn.tsx`
- **Interfaces**:
  - Props: `{ column: Column, boardId: string, allowAddCard: boolean, isValidTarget: boolean, isOver: boolean }`
- **Dependencies**: `@dnd-kit/core` (useDroppable)
- **Reuses**: Renders existing Column content, adds border highlight logic

### useMoveCard hook (Frontend)

- **Purpose**: TanStack Query mutation with optimistic update and rollback for card movement
- **Location**: `packages/web/src/features/board/hooks/useMoveCard.ts`
- **Interfaces**:
  - Input: `{ cardId: string, targetColumnId: string, position: number }`
  - Optimistic: snapshot board cache, apply move, rollback on error
- **Dependencies**: `@tanstack/react-query`, `apiClient`
- **Reuses**: Same invalidation pattern as `useCreateCard`

### CardService.move (Backend)

- **Purpose**: Validate adjacency, update card's column and position, recalculate affected positions
- **Location**: `packages/api/src/services/card.service.ts` (extend)
- **Interfaces**:
  - `move(cardId: string, targetColumnId: string, position: number): Card`
- **Dependencies**: CardRepository, ColumnRepository
- **Reuses**: Existing validation patterns, NotFoundError, ValidationError

### CardRepository extensions (Backend)

- **Purpose**: Data access for move operations
- **Location**: `packages/api/src/repositories/card.repository.ts` (extend)
- **Interfaces**:
  - `updateColumn(cardId: string, columnId: string, position: number): Card`
  - `updatePositions(columnId: string, updates: { id: string, position: number }[]): void`
- **Dependencies**: better-sqlite3
- **Reuses**: Existing SQLite patterns

---

## Data Models

### MoveCardInput (shared schema)

```typescript
// packages/shared/src/validation/card.schema.ts
const moveCardSchema = z.object({
  targetColumnId: z.string().min(1, 'Target column ID is required'),
  position: z.number().int().min(0, 'Position must be non-negative'),
})
```

### Adjacency Rule

```
Columns by position:  0 (To Do) ↔ 1 (In Progress) ↔ 2 (Done)
Adjacent = |source.position - target.position| === 1
Same column reorder = source.columnId === targetColumnId (always valid)
```

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
|---------------|----------|-------------|
| Non-adjacent column move | Backend 400 + Frontend rejects before API call | Card snaps back, no error shown (prevented by UI) |
| Card not found | Backend 404 | Error toast, board refetch |
| Column not found | Backend 404 | Error toast, board refetch |
| Network failure | Frontend rollback | Card snaps back, error toast |
| Concurrent move conflict | Backend accepts first, second gets stale positions | Second user sees board refetch with correct state |

---

## Tech Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| DnD library | `@dnd-kit` | Modern, accessible, performant, sortable built-in, React 18 support |
| Adjacency check location | Both client + server | Client for UX (instant feedback), server for integrity |
| Position recalculation | Recalculate all positions in affected columns | Prevents gaps/conflicts, simple logic |
| Optimistic update scope | Entire board cache | Board is a single query; simpler than partial updates |
