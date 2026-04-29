# Card Deletion Specification

## Problem Statement

O usuário precisa remover cards que não são mais necessários do board. Atualmente não existe forma de excluir um card uma vez criado — ele permanece no board indefinidamente. É necessário permitir a exclusão com confirmação para evitar perda acidental de dados.

## Goals

- [ ] Usuário consegue deletar qualquer card do board de qualquer coluna
- [ ] Sistema exige confirmação antes de deletar para prevenir exclusões acidentais
- [ ] Card é removido imediatamente da UI e persistido no banco
- [ ] Posições dos cards restantes na coluna são recalculadas automaticamente
- [ ] Cobertura de testes ≥ 85% em todas as camadas

## Out of Scope

Explicitamente excluído. Documentado para prevenir scope creep.

| Feature | Reason |
|---------|--------|
| Soft delete / lixeira | Simplificar — deleção é permanente neste incremento |
| Undo (desfazer) | Feature separada (requer histórico de ações) |
| Deletar múltiplos cards de uma vez | Complexidade desnecessária |
| Bulk actions (selecionar e deletar) | Feature separada |
| Arquivar card (em vez de deletar) | Feature separada |

---

## User Stories

### P1: Deletar Card ⭐ MVP

**User Story**: As a user, I want to delete a card from the board so that I can remove tasks that are no longer relevant.

**Why P1**: Funcionalidade essencial de gestão — sem exclusão o board acumula cards obsoletos indefinidamente.

**Acceptance Criteria**:

1. WHEN user views a card THEN system SHALL display a delete button/icon on the card
2. WHEN user clicks the delete button THEN system SHALL display a confirmation dialog asking "Are you sure you want to delete this card?"
3. WHEN user confirms deletion THEN system SHALL remove the card from the database
4. WHEN user confirms deletion THEN system SHALL immediately remove the card from the UI without requiring a page refresh
5. WHEN user confirms deletion THEN system SHALL recalculate positions of remaining cards in that column (fill the gap)
6. WHEN user cancels the deletion dialog THEN system SHALL keep the card unchanged and dismiss the dialog
7. WHEN delete API fails THEN system SHALL display an error message and keep the card visible

**Independent Test**: Criar um card, clicar no botão de deletar, confirmar a exclusão, e ver que o card desaparece imediatamente do board.

---

### P2: Feedback Visual de Exclusão

**User Story**: As a user, I want clear visual feedback when deleting so that I feel confident about what I'm doing.

**Why P2**: Melhora a UX mas não bloqueia a funcionalidade core.

**Acceptance Criteria**:

1. WHEN user hovers over the delete button THEN system SHALL display a visual hint (tooltip or color change) indicating the action
2. WHEN deletion is in progress THEN system SHALL display a loading state on the confirmation button
3. WHEN card is being deleted THEN system SHALL apply a fade-out animation before removing from the DOM

**Independent Test**: Deletar um card e observar animação suave de saída.

---

## Edge Cases

- WHEN card to be deleted does not exist (already deleted) THEN system SHALL return 404 and display an appropriate message
- WHEN column has only one card and it's deleted THEN system SHALL display the empty column correctly
- WHEN user rapidly clicks delete on multiple cards THEN system SHALL handle each deletion independently without race conditions
- WHEN API returns error during deletion THEN system SHALL rollback the optimistic removal and show the card again with an error toast

---

## Requirement Traceability

| Requirement ID | Story | Description | Status |
|---|---|---|---|
| DEL-01 | P1: Deletar Card | Delete button visible on card | Pending |
| DEL-02 | P1: Deletar Card | Confirmation dialog on click | Pending |
| DEL-03 | P1: Deletar Card | Remove card from database on confirm | Pending |
| DEL-04 | P1: Deletar Card | Immediate UI removal (optimistic) | Pending |
| DEL-05 | P1: Deletar Card | Recalculate positions after deletion | Pending |
| DEL-06 | P1: Deletar Card | Cancel dialog keeps card unchanged | Pending |
| DEL-07 | P1: Deletar Card | Error handling on API failure | Pending |
| DEL-08 | P2: Feedback Visual | Delete button hover feedback | Pending |
| DEL-09 | P2: Feedback Visual | Loading state on confirm button | Pending |
| DEL-10 | P2: Feedback Visual | Fade-out animation | Pending |
| DEL-11 | Edge Case | 404 for already-deleted card | Pending |
| DEL-12 | Edge Case | Empty column after last card deleted | Pending |
| DEL-13 | Edge Case | Concurrent deletions handled | Pending |
| DEL-14 | Edge Case | Rollback on API error | Pending |

**Coverage:** 14 total, 0 mapped to tasks, 14 unmapped ⚠️

---

## Success Criteria

- [ ] Usuário consegue deletar qualquer card de qualquer coluna em < 3 cliques
- [ ] Deleção acidental é prevenida pela confirmação obrigatória
- [ ] Card desaparece instantaneamente da UI após confirmação (otimistic update)
- [ ] Posições dos cards restantes ficam consistentes (sem gaps)
- [ ] Zero erros ao deletar cards em qualquer cenário coberto pelos edge cases
