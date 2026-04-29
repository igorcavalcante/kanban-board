# Card Movement Specification

## Problem Statement

O usuário precisa movimentar cards entre as colunas do board (To Do → In Progress → Done) e reordenar cards dentro de uma mesma coluna. A interação deve ser via drag-and-drop para uma experiência fluida e intuitiva. A movimentação é sequencial — só é possível mover para colunas adjacentes (To Do ↔ In Progress ↔ Done, com retrocesso permitido).

## Goals

- [ ] Usuário consegue arrastar um card de uma coluna para uma coluna adjacente (para frente ou para trás)
- [ ] Usuário consegue reordenar cards dentro da mesma coluna via drag-and-drop
- [ ] Movimentação é restrita a colunas adjacentes (To Do ↔ In Progress ↔ Done)
- [ ] Posição do card é persistida no banco após soltar

## Out of Scope

| Feature | Reason |
|---------|--------|
| Mover múltiplos cards de uma vez | Complexidade desnecessária neste incremento |
| Mover via teclado (acessibilidade avançada) | Feature separada |
| Animações de transição elaboradas | Nice-to-have futuro |
| Mover cards entre boards diferentes | Apenas 1 board existe |
| Histórico de movimentações | Feature separada (audit log) |

---

## User Stories

### P1: Mover Card entre Colunas ⭐ MVP

**User Story**: As a user, I want to drag a card from one column to an adjacent column so that I can update the task status.

**Why P1**: Funcionalidade central do Kanban — sem movimentação o board é estático.

**Acceptance Criteria**:

1. WHEN user starts dragging a card THEN system SHALL display visual feedback (card lifted, drop zones highlighted)
2. WHEN user drags card to an adjacent column THEN system SHALL highlight that column as a valid drop target
3. WHEN user drops card on the next column THEN system SHALL move the card to that column and persist the change
4. WHEN user drops card on any non-adjacent column THEN system SHALL reject the drop and return the card to its original position
5. WHEN user drops card outside any valid target THEN system SHALL return the card to its original position
6. WHEN card is moved successfully THEN system SHALL update positions of affected cards in both columns
7. WHEN API returns error on move THEN system SHALL roll back the card to its original position and display error message

**Independent Test**: Arrastar card de "To Do" para "In Progress", soltar, ver card na nova coluna. Recarregar e confirmar persistência. Tentar arrastar de "To Do" para "Done" e ver que não é permitido. Arrastar de "In Progress" para "To Do" e ver que funciona (retrocesso permitido).

---

### P1: Reordenar Card na Mesma Coluna ⭐ MVP

**User Story**: As a user, I want to drag a card up or down within the same column so that I can prioritize my tasks.

**Why P1**: Priorização é essencial para gestão de tarefas.

**Acceptance Criteria**:

1. WHEN user drags a card within the same column THEN system SHALL show a drop indicator between cards
2. WHEN user drops card at a new position in the same column THEN system SHALL reorder the card and update positions
3. WHEN card is reordered THEN system SHALL persist the new position order
4. WHEN user drops card at its original position THEN system SHALL NOT trigger any API call

**Independent Test**: Arrastar o segundo card para cima do primeiro na mesma coluna. Verificar que a ordem mudou e persiste após reload.

---

### P2: Validação de Fluxo Sequencial (Adjacência)

**User Story**: As a developer, I want the API to enforce sequential movement rules so that the workflow is respected regardless of the client.

**Why P2**: Garante integridade do fluxo mesmo com clientes alternativos ou bugs no frontend.

**Acceptance Criteria**:

1. WHEN PATCH /cards/:id/move is called with a non-adjacent columnId THEN system SHALL return 400 with message explaining the adjacency rule
2. WHEN PATCH /cards/:id/move is called with an adjacent columnId THEN system SHALL return 200 with updated card
3. WHEN card is in "To Do" THEN system SHALL allow move only to "In Progress"
4. WHEN card is in "In Progress" THEN system SHALL allow move to "To Do" or "Done" (both adjacent)
5. WHEN card is in "Done" THEN system SHALL allow move only to "In Progress"

**Independent Test**: Via curl, tentar PATCH card de "To Do" direto para "Done" — deve retornar 400. Mover de "In Progress" para "To Do" — deve retornar 200. Mover de "To Do" para "In Progress" — deve retornar 200.

---

### P2: Feedback Visual de Drag

**User Story**: As a user, I want clear visual feedback during drag so that I know where I can and cannot drop.

**Why P2**: Importante para UX mas o core funciona sem feedback visual elaborado.

**Acceptance Criteria**:

1. WHEN user starts dragging THEN system SHALL show a drag overlay (semi-transparent copy of the card)
2. WHEN dragging over an adjacent column THEN system SHALL highlight the column border
3. WHEN dragging over a non-adjacent column THEN system SHALL show invalid indicator (e.g., no highlight)
4. WHEN dragging over the same column THEN system SHALL show drop position indicator between cards

**Independent Test**: Iniciar drag de um card em "To Do", verificar que "In Progress" destaca e "Done" fica inativo. Iniciar drag de um card em "In Progress", verificar que tanto "To Do" quanto "Done" destacam (ambos adjacentes).

---

### P3: Optimistic Update no Move

**User Story**: As a user, I want the card to move instantly when I drop it so that the interaction feels responsive.

**Why P3**: Melhora a percepção de performance, mas funciona com refetch simples.

**Acceptance Criteria**:

1. WHEN card is dropped on valid target THEN system SHALL immediately update the UI (optimistic) before API confirms
2. WHEN API confirms move THEN system SHALL keep the optimistic state
3. WHEN API rejects move THEN system SHALL roll back to previous position and show error toast

---

## Edge Cases

- WHEN card is the only card in a column and is moved out THEN system SHALL display empty column placeholder
- WHEN card is moved to a column that already has cards THEN system SHALL place it at the end (last position) by default
- WHEN card is dropped at a specific position between cards THEN system SHALL insert at that position and shift others
- WHEN two users move the same card simultaneously THEN system SHALL accept the first and reject the second with conflict error
- WHEN network is slow and user drags again before first move completes THEN system SHALL queue or ignore the second drag
- WHEN card is dragged but mouse leaves the browser window THEN system SHALL cancel the drag and restore original position

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
|----------------|-------|-------|--------|
| MOVE-01 | P1: Mover entre Colunas | Design | Pending |
| MOVE-02 | P1: Mover entre Colunas | Design | Pending |
| MOVE-03 | P1: Mover entre Colunas | Design | Pending |
| MOVE-04 | P1: Mover entre Colunas | Design | Pending |
| MOVE-05 | P1: Mover entre Colunas | Design | Pending |
| MOVE-06 | P1: Mover entre Colunas | Design | Pending |
| MOVE-07 | P1: Mover entre Colunas | Design | Pending |
| MOVE-08 | P1: Reordenar na Coluna | Design | Pending |
| MOVE-09 | P1: Reordenar na Coluna | Design | Pending |
| MOVE-10 | P1: Reordenar na Coluna | Design | Pending |
| MOVE-11 | P1: Reordenar na Coluna | Design | Pending |
| MOVE-12 | P2: Validação Sequencial | Design | Pending |
| MOVE-13 | P2: Validação Sequencial | Design | Pending |
| MOVE-14 | P2: Validação Sequencial | Design | Pending |
| MOVE-15 | P2: Validação Sequencial | Design | Pending |
| MOVE-16 | P2: Validação Sequencial | Design | Pending |
| MOVE-17 | P2: Feedback Visual | Design | Pending |
| MOVE-18 | P2: Feedback Visual | Design | Pending |
| MOVE-19 | P2: Feedback Visual | Design | Pending |
| MOVE-20 | P2: Feedback Visual | Design | Pending |
| MOVE-21 | P3: Optimistic Update | Design | Pending |
| MOVE-22 | P3: Optimistic Update | Design | Pending |
| MOVE-23 | P3: Optimistic Update | Design | Pending |

**Coverage:** 23 total, 0 mapped to tasks, 23 unmapped ⚠️

---

## Success Criteria

- [ ] Usuário consegue mover card entre colunas adjacentes via drag-and-drop em < 1 segundo
- [ ] Tentativa de mover para coluna não-adjacente é rejeitada visualmente e via API
- [ ] Reordenação dentro da coluna persiste após reload
- [ ] Zero dados corrompidos: posições sempre contíguas (0, 1, 2...) após qualquer operação
- [ ] Cobertura de testes ≥ 85% na feature de movimentação
