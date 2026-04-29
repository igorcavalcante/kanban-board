# Card Creation Specification

## Problem Statement

O usuário precisa visualizar um quadro Kanban com colunas fixas e criar cards para organizar suas tarefas. Atualmente não existe nenhuma aplicação implementada — é necessário construir a infraestrutura completa (monorepo, backend, frontend) e entregar a primeira feature funcional: criar e visualizar cards em um board.

## Goals

- [ ] Usuário consegue visualizar um board com 3 colunas fixas (To Do, In Progress, Done)
- [ ] Usuário consegue criar um card com título e descrição em qualquer coluna
- [ ] Cards são persistidos no banco de dados e sobrevivem a reloads
- [ ] Cobertura de testes ≥ 85% em todas as camadas

## Out of Scope

Explicitamente excluído. Documentado para prevenir scope creep.

| Feature | Reason |
|---------|--------|
| Autenticação/login | Simplificar primeiro incremento |
| Drag-and-drop de cards | Feature separada (mover cards) |
| Múltiplos boards | Apenas 1 board padrão neste incremento |
| Labels, assignees, due dates | Card simples primeiro |
| Edição/exclusão de cards | Feature separada |
| Colunas customizáveis | Colunas fixas neste incremento |
| Real-time/WebSockets | REST é suficiente por enquanto |

---

## User Stories

### P1: Visualizar Board ⭐ MVP

**User Story**: As a user, I want to see a Kanban board with columns so that I can understand the status of my tasks at a glance.

**Why P1**: Sem board visível, não há onde criar cards.

**Acceptance Criteria**:

1. WHEN user navigates to the app root THEN system SHALL redirect to the default board page
2. WHEN user views a board THEN system SHALL display 3 columns: "To Do", "In Progress", "Done"
3. WHEN board has cards THEN system SHALL display each card in its respective column ordered by position
4. WHEN board has no cards THEN system SHALL display empty columns with placeholder text
5. WHEN API is unreachable THEN system SHALL display an error message with retry option

**Independent Test**: Abrir o app no browser e ver o board com 3 colunas renderizadas corretamente.

---

### P1: Criar Card ⭐ MVP

**User Story**: As a user, I want to create a card in a column so that I can track a new task.

**Why P1**: Funcionalidade central — sem criar cards o board é inútil.

**Acceptance Criteria**:

1. WHEN user views the "To Do" column THEN system SHALL display an "Add card" button
2. WHEN user views "In Progress" or "Done" columns THEN system SHALL NOT display an "Add card" button (cards can only be created in To Do)
3. WHEN user clicks "Add card" in the "To Do" column THEN system SHALL display a form with fields: title (required), description (optional)
4. WHEN user submits form with valid title THEN system SHALL create the card and display it immediately at the bottom of the column (without requiring page refresh)
5. WHEN user submits form with empty title THEN system SHALL display validation error and NOT submit
6. WHEN card is created successfully THEN system SHALL persist it in the database (survives page reload)
7. WHEN user cancels the form THEN system SHALL hide the form without creating a card
8. WHEN API returns error on creation THEN system SHALL display error message and preserve form data

**Independent Test**: Clicar "Add card" na coluna "To Do", preencher título "Minha tarefa", submeter, ver card aparecer instantaneamente sem refresh. Verificar que "In Progress" e "Done" não têm botão "Add card".

---

### P2: Board com Seed Automático

**User Story**: As a developer, I want the system to automatically create a default board with fixed columns on first run so that the app is immediately usable.

**Why P2**: Necessário para P1 funcionar, mas é infraestrutura, não feature visível.

**Acceptance Criteria**:

1. WHEN the API starts and no boards exist THEN system SHALL create a default board named "My Board"
2. WHEN default board is created THEN system SHALL create 3 columns in order: "To Do" (position 0), "In Progress" (position 1), "Done" (position 2)
3. WHEN default board already exists THEN system SHALL NOT create duplicates on restart

**Independent Test**: Iniciar a API com banco vazio, verificar via GET /boards/:id que o board existe com 3 colunas.

---

### P2: API REST Completa

**User Story**: As a frontend developer, I want a well-structured REST API so that I can build UI features reliably.

**Why P2**: Suporte técnico para P1. API deve retornar dados estruturados e erros consistentes.

**Acceptance Criteria**:

1. WHEN GET /boards/:id is called THEN system SHALL return board with nested columns and cards (full object)
2. WHEN POST /boards/:boardId/cards is called with valid body THEN system SHALL return 201 with created card
3. WHEN POST /boards/:boardId/cards is called with invalid body THEN system SHALL return 400 with validation errors
4. WHEN resource is not found THEN system SHALL return 404 with `{ error: "Not Found", message: "..." }`
5. WHEN an unhandled error occurs THEN system SHALL return 500 with generic error (no stack trace in production)

**Independent Test**: Testar todos os endpoints com curl/httpie e validar status codes e response bodies.

---

### P3: Feedback Visual de Loading

**User Story**: As a user, I want to see loading indicators so that I know the app is working when data is being fetched.

**Why P3**: Nice-to-have para UX — app funciona sem isso.

**Acceptance Criteria**:

1. WHEN board data is being fetched THEN system SHALL display a loading skeleton/spinner
2. WHEN card creation is in progress THEN system SHALL disable the submit button and show loading state

---

## Edge Cases

- WHEN title exceeds 255 characters THEN system SHALL reject with validation error
- WHEN description exceeds 5000 characters THEN system SHALL reject with validation error
- WHEN boardId in URL doesn't exist THEN system SHALL display "Board not found" page
- WHEN multiple cards are created rapidly THEN system SHALL assign correct sequential positions without conflicts
- WHEN card is created in a column that has other cards THEN system SHALL place it at the last position (bottom)
- WHEN user tries to create card in "In Progress" or "Done" via API THEN system SHALL reject with 400 error
- WHEN card is created THEN system SHALL update the UI immediately without requiring page refresh (cache invalidation)

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
|----------------|-------|-------|--------|
| CARD-01 | P1: Visualizar Board | Design | Pending |
| CARD-02 | P1: Visualizar Board | Design | Pending |
| CARD-03 | P1: Visualizar Board | Design | Pending |
| CARD-04 | P1: Visualizar Board | Design | Pending |
| CARD-05 | P1: Visualizar Board | Design | Pending |
| CARD-06 | P1: Criar Card | Design | Pending |
| CARD-07 | P1: Criar Card | Design | Pending |
| CARD-08 | P1: Criar Card | Design | Pending |
| CARD-09 | P1: Criar Card | Design | Pending |
| CARD-10 | P1: Criar Card | Design | Pending |
| CARD-11 | P1: Criar Card | Design | Pending |
| CARD-12 | P2: Board Seed | Design | Pending |
| CARD-13 | P2: Board Seed | Design | Pending |
| CARD-14 | P2: Board Seed | Design | Pending |
| CARD-15 | P2: API REST | Design | Pending |
| CARD-16 | P2: API REST | Design | Pending |
| CARD-17 | P2: API REST | Design | Pending |
| CARD-18 | P2: API REST | Design | Pending |
| CARD-19 | P2: API REST | Design | Pending |
| CARD-20 | P3: Loading | Design | Pending |
| CARD-21 | P3: Loading | Design | Pending |

**Coverage:** 21 total, 0 mapped to tasks, 21 unmapped ⚠️

---

## Success Criteria

- [ ] Usuário consegue criar um card e vê-lo persistido após reload em menos de 5 segundos
- [ ] API responde com status codes corretos para todos os cenários (happy path + erros)
- [ ] Zero erros de TypeScript em build de produção (`npm run build` sem warnings)
- [ ] Cobertura de testes ≥ 85% (unit + integration) medida por vitest --coverage
- [ ] App funciona em Chrome, Firefox e Safari (desktop)
