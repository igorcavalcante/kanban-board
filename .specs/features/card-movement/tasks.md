# Card Movement Tasks

**Design**: `.specs/features/card-movement/design.md`
**Status**: Draft

---

## Execution Plan

### Phase 1: Foundation (Sequential)

```
T1 → T2 → T3
```

### Phase 2: Backend + Frontend Core (Parallel OK)

```
     ┌→ T4 [P] ─┐
T3 ──┤           ├──→ T7
     └→ T5 [P] ─┘
          ↓
         T6
```

### Phase 3: Integration (Sequential)

```
T7 → T8
```

---

## Task Breakdown

### T1: Add moveCard schema to shared package

**What**: Create Zod validation schema for card movement input
**Where**: `packages/shared/src/validation/card.schema.ts`
**Depends on**: None
**Reuses**: Existing schema patterns in same file
**Requirement**: MOVE-03, MOVE-12

**Done when**:

- [ ] `moveCardSchema` exported with `targetColumnId` (string, required) and `position` (int, >= 0)
- [ ] `MoveCardInput` type exported
- [ ] Unit tests for schema validation (valid, invalid targetColumnId, negative position)
- [ ] Gate check passes: `npm run test -w @board/shared -- --run`

**Tests**: unit
**Gate**: quick

---

### T2: Extend CardRepository with move operations

**What**: Add `updateColumn` and `updatePositions` methods to repository interface and SQLite implementation
**Where**: `packages/api/src/repositories/interfaces/card.repository.ts`, `packages/api/src/repositories/card.repository.ts`
**Depends on**: T1
**Reuses**: Existing SqliteCardRepository patterns
**Requirement**: MOVE-06

**Done when**:

- [ ] Interface has `updateColumn(cardId, columnId, position): Card` and `updatePositions(columnId, updates): void`
- [ ] SQLite implementation uses transaction for position updates
- [ ] Integration tests with in-memory SQLite verify move + position recalculation
- [ ] Gate check passes: `npm run test -w @board/api -- --run`

**Tests**: integration
**Gate**: quick

---

### T3: Implement CardService.move with adjacency validation

**What**: Add `move()` method to CardService that validates adjacency, updates column, and recalculates positions
**Where**: `packages/api/src/services/card.service.ts`
**Depends on**: T2
**Reuses**: Existing ValidationError/NotFoundError patterns, ColumnRepository.getById
**Requirement**: MOVE-03, MOVE-04, MOVE-12, MOVE-13, MOVE-14, MOVE-15, MOVE-16

**Done when**:

- [ ] `move(cardId, targetColumnId, position)` validates: card exists, target column exists, adjacency rule
- [ ] Same-column reorder (no adjacency check needed) works
- [ ] Positions recalculated in source column (fill gap) and target column (make space)
- [ ] Unit tests with mocked repos cover: valid move, non-adjacent rejection, same-column reorder, card not found
- [ ] Gate check passes: `npm run test -w @board/api -- --run`

**Tests**: unit
**Gate**: quick

---

### T4: Add PATCH /api/cards/:id/move route [P]

**What**: Create controller method and route for card movement endpoint
**Where**: `packages/api/src/controllers/card.controller.ts`, `packages/api/src/routes/index.ts`
**Depends on**: T3
**Reuses**: Existing controller/route patterns, asyncHandler
**Requirement**: MOVE-12, MOVE-13

**Done when**:

- [ ] `CardController.move` parses body and calls `CardService.move`
- [ ] Route `PATCH /api/cards/:id/move` registered
- [ ] Integration tests with Supertest: 200 valid move, 400 non-adjacent, 404 card not found, same-column reorder
- [ ] Gate check passes: `npm run test -w @board/api -- --run`

**Tests**: integration
**Gate**: full

---

### T5: Add apiClient.patch + useMoveCard hook [P]

**What**: Extend API client with PATCH method and create useMoveCard mutation hook with optimistic update
**Where**: `packages/web/src/lib/api-client.ts`, `packages/web/src/features/board/hooks/useMoveCard.ts`
**Depends on**: T3
**Reuses**: Existing apiClient pattern, useCreateCard mutation pattern
**Requirement**: MOVE-21, MOVE-22, MOVE-23

**Done when**:

- [ ] `apiClient.patch` method added
- [ ] `useMoveCard` hook does optimistic update: snapshots board cache, applies move, rolls back on error
- [ ] Invalidates `['board']` queries on settle
- [ ] Unit tests with MSW: successful move updates cache, failed move triggers rollback
- [ ] Gate check passes: `npm run test -w @board/web -- --run`

**Tests**: unit
**Gate**: quick

---

### T6: Install @dnd-kit and create DnD components

**What**: Install dnd-kit packages and create DraggableCard, DroppableColumn, DndBoardView components
**Where**: `packages/web/src/features/board/components/DraggableCard.tsx`, `DroppableColumn.tsx`, `DndBoardView.tsx`
**Depends on**: T5
**Reuses**: Existing Card and Column components (renders them inside)
**Requirement**: MOVE-01, MOVE-02, MOVE-05, MOVE-08, MOVE-09, MOVE-17, MOVE-18, MOVE-19, MOVE-20

**Done when**:

- [ ] `@dnd-kit/core` and `@dnd-kit/sortable` installed
- [ ] `DraggableCard` wraps Card with useSortable
- [ ] `DroppableColumn` wraps Column content with useDroppable + visual feedback (blue=valid, gray=invalid)
- [ ] `DndBoardView` manages DndContext, validates adjacency on drag-over, handles drag-end
- [ ] Adjacency check: only adjacent columns highlighted as valid drop targets
- [ ] Same-column reorder: shows position indicator between cards
- [ ] Component tests verify: drag overlay renders, valid/invalid column highlighting
- [ ] Gate check passes: `npm run test -w @board/web -- --run`

**Tests**: unit
**Gate**: quick

---

### T7: Integrate DnD into BoardPage

**What**: Replace BoardView with DndBoardView in BoardPage, wire useMoveCard hook to DnD events
**Where**: `packages/web/src/features/board/pages/BoardPage.tsx`
**Depends on**: T4, T6
**Reuses**: Existing BoardPage structure
**Requirement**: MOVE-01, MOVE-03, MOVE-07

**Done when**:

- [ ] BoardPage uses DndBoardView instead of BoardView
- [ ] onDragEnd calls useMoveCard.mutate with correct params
- [ ] Invalid drops (non-adjacent) are cancelled client-side (no API call)
- [ ] Error state shows toast/message on move failure
- [ ] All existing tests still pass (no regression)
- [ ] Gate check passes: `npm run test -- --run`

**Tests**: integration
**Gate**: full

---

### T8: End-to-end validation

**What**: Integration test verifying full move flow (drag simulation → API → persistence)
**Where**: `packages/api/src/routes/routes.test.ts` (extend)
**Depends on**: T7
**Reuses**: Existing route test patterns
**Requirement**: MOVE-03, MOVE-04, MOVE-06, MOVE-10, MOVE-11

**Done when**:

- [ ] Test: move card from To Do to In Progress → 200, card in new column
- [ ] Test: move card from To Do to Done → 400 (non-adjacent)
- [ ] Test: reorder card in same column → 200, positions updated
- [ ] Test: move card from Done to In Progress → 200 (retrocesso)
- [ ] Test: positions are contiguous after all operations
- [ ] Gate check passes: `npm run test -- --run`
- [ ] All tests pass (total count stable or increased)

**Tests**: integration
**Gate**: build

---

## Parallel Execution Map

```
Phase 1 (Sequential):
  T1 ──→ T2 ──→ T3

Phase 2 (Parallel):
  T3 complete, then:
    ├── T4 [P]  (backend route)
    └── T5 [P]  (frontend hook)
              ↓
             T6   (DnD components, depends on T5)

Phase 3 (Sequential):
  T4 + T6 complete, then:
    T7 ──→ T8
```

---

## Task Granularity Check

| Task | Scope | Status |
|------|-------|--------|
| T1: moveCard schema | 1 schema + tests | ✅ Granular |
| T2: Repository extensions | 1 interface + 1 impl (same concept) | ✅ Granular |
| T3: CardService.move | 1 method + validation logic | ✅ Granular |
| T4: PATCH route + controller | 1 endpoint + 1 handler | ✅ Granular |
| T5: apiClient.patch + useMoveCard | 1 utility method + 1 hook (tightly coupled) | ✅ Granular |
| T6: DnD components (3) | 3 components (DraggableCard, DroppableColumn, DndBoardView) | ⚠️ OK — cohesive DnD unit |
| T7: Integration in BoardPage | 1 page modification | ✅ Granular |
| T8: E2E validation | Test-only task | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (body) | Diagram Shows | Status |
|------|-------------------|---------------|--------|
| T1 | None | No incoming arrows | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |
| T4 | T3 | T3 → T4 | ✅ Match |
| T5 | T3 | T3 → T5 | ✅ Match |
| T6 | T5 | T5 → T6 | ✅ Match |
| T7 | T4, T6 | T4 → T7, T6 → T7 | ✅ Match |
| T8 | T7 | T7 → T8 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer | Matrix Requires | Task Says | Status |
|------|-----------|----------------|-----------|--------|
| T1 | Shared validation | unit | unit | ✅ OK |
| T2 | Backend repository | integration | integration | ✅ OK |
| T3 | Backend service | unit | unit | ✅ OK |
| T4 | Backend controller/route | integration | integration | ✅ OK |
| T5 | Frontend hooks | unit | unit | ✅ OK |
| T6 | Frontend components | unit | unit | ✅ OK |
| T7 | Frontend page (integration) | integration | integration | ✅ OK |
| T8 | API routes (e2e flow) | integration | integration | ✅ OK |
