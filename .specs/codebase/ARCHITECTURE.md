# Architecture

**Pattern:** Monorepo — Clean Architecture (lightweight) with feature-based frontend and layered backend

## High-Level Structure

```
board/
├── packages/
│   ├── web/                  # Frontend — React SPA
│   ├── api/                  # Backend — Express REST API
│   └── shared/               # Shared types, constants, validation schemas
├── package.json              # Workspace root (npm workspaces)
├── tsconfig.base.json        # Shared TypeScript config
└── vitest.workspace.ts       # Unified test runner config
```

The system follows a **client-server** architecture where the React SPA communicates with the Express API exclusively through REST endpoints. The `shared` package contains TypeScript types, validation schemas (Zod), and constants reused across both packages.

## Identified Patterns

### Repository Pattern (Backend)

**Location:** `packages/api/src/repositories/`
**Purpose:** Abstract data access from business logic, enabling testability and future database migration
**Implementation:** Each entity has a repository interface and a SQLite implementation using `better-sqlite3`
**Example:** `BoardRepository` → `SqliteBoardRepository`

### Service Layer (Backend)

**Location:** `packages/api/src/services/`
**Purpose:** Encapsulate business rules, orchestrate repositories, and enforce domain invariants
**Implementation:** Stateless service classes injected with repository dependencies (constructor injection)
**Example:** `CardService.moveCard(cardId, targetColumnId, position)` validates board state before persisting

### Controller Pattern (Backend)

**Location:** `packages/api/src/controllers/`
**Purpose:** Handle HTTP concerns (request parsing, validation, response formatting, status codes)
**Implementation:** Express route handlers that delegate to services. Controllers never access repositories directly.
**Example:** `CardController.create` → validates body with Zod → calls `CardService.create` → returns 201

### Custom Hooks Pattern (Frontend)

**Location:** `packages/web/src/hooks/`
**Purpose:** Encapsulate data fetching, mutations, and state logic reusable across components
**Implementation:** Thin wrappers around TanStack Query's `useQuery`/`useMutation` with typed API calls
**Example:** `useBoard(boardId)` returns `{ data, isLoading, error }` with auto-refetch on focus

### Component Composition (Frontend)

**Location:** `packages/web/src/features/*/components/`
**Purpose:** Build UI from small, focused components; separate presentational from container logic
**Implementation:** Feature folders group related components, hooks, and types. Shared UI primitives live in `packages/web/src/components/ui/`
**Example:** `<BoardView>` (container) → `<Column>` → `<Card>` (presentational)

### Optimistic Updates (Frontend)

**Location:** Inside mutation hooks (`packages/web/src/hooks/mutations/`)
**Purpose:** Instant UI feedback for drag-and-drop and card operations without waiting for server response
**Implementation:** TanStack Query's `onMutate` / `onError` / `onSettled` pattern with cache rollback on failure
**Example:** `useMoveCard` optimistically reorders cards in cache, rolls back if API returns error

## Data Flow

### Card Lifecycle (Create → Move → Archive)

```
User Action → React Component → useMutation hook → API call (fetch)
    ↓ (optimistic)                                       ↓
TanStack Query Cache ←──── onSettled ←──── Express Controller
                                                  ↓
                                           CardService (validates)
                                                  ↓
                                           CardRepository (SQLite)
```

### Board Loading

```
Route Match (/boards/:id) → BoardPage (loader) → useBoard(id)
    ↓
TanStack Query checks cache → stale? → GET /api/boards/:id
    ↓                                        ↓
Cache Hit (fresh) → render                Express Controller
                                              ↓
                                         BoardService.getById()
                                              ↓
                                         Repository (JOIN columns + cards)
                                              ↓
                                         JSON Response → Cache Update → Re-render
```

### Authentication Flow

```
Login Form → POST /api/auth/login → AuthController → AuthService
    ↓                                                      ↓
Store JWT (httpOnly cookie)                         Validate credentials
    ↓                                                      ↓
React Query setQueryData(user)                     Generate JWT + Refresh Token
    ↓                                                      ↓
ProtectedRoute renders children                    Set httpOnly cookies
```

## Code Organization

**Approach:** Feature-based (frontend) + Layer-based (backend)

### Frontend (`packages/web/`)

```
src/
├── app/                    # App shell, providers, router config
│   ├── App.tsx
│   ├── providers.tsx       # QueryClient, Router wrapping
│   └── router.tsx          # React Router route definitions
├── features/               # Feature modules (self-contained)
│   ├── boards/
│   │   ├── components/     # BoardList, BoardCard, CreateBoardModal
│   │   ├── hooks/          # useBoards, useCreateBoard
│   │   ├── pages/          # BoardsPage (route entry point)
│   │   └── types.ts
│   ├── board/
│   │   ├── components/     # BoardView, Column, Card, DragOverlay
│   │   ├── hooks/          # useBoard, useMoveCard, useCreateCard
│   │   ├── pages/          # BoardPage
│   │   └── types.ts
│   └── auth/
│       ├── components/     # LoginForm, RegisterForm
│       ├── hooks/          # useLogin, useLogout, useCurrentUser
│       ├── pages/          # LoginPage, RegisterPage
│       └── guards.tsx      # ProtectedRoute, GuestRoute
├── components/
│   └── ui/                 # Shared primitives: Button, Input, Modal, Spinner
├── hooks/                  # Global hooks: useDebounce, useMediaQuery
├── lib/                    # Utilities: api-client, cn(), constants
└── styles/                 # Tailwind base, global CSS
```

### Backend (`packages/api/`)

```
src/
├── controllers/            # HTTP handlers (thin, delegates to services)
├── services/               # Business logic (testable, no HTTP concerns)
├── repositories/           # Data access (SQLite via better-sqlite3)
│   └── interfaces/         # Repository interfaces (for DI/testing)
├── middleware/             # Auth, error handling, validation, logging
├── routes/                 # Express router definitions
├── database/
│   ├── migrations/         # Schema migrations (SQL files)
│   └── connection.ts       # SQLite connection factory
├── types/                  # API-specific types
├── utils/                  # Helpers: password hashing, token generation
└── server.ts               # Express app setup and export
```

### Shared (`packages/shared/`)

```
src/
├── types/                  # Entity types shared across frontend/backend
│   ├── board.ts            # Board, Column, Card interfaces
│   ├── user.ts             # User, AuthPayload
│   └── api.ts              # API response wrappers, pagination
├── validation/             # Zod schemas (reused for frontend forms + backend validation)
│   ├── board.schema.ts
│   ├── card.schema.ts
│   └── auth.schema.ts
└── constants/              # Shared constants: limits, statuses, error codes
```

**Module boundaries:**

- Frontend imports from `@board/shared` for types and validation — never imports from `@board/api`
- Backend imports from `@board/shared` for types and validation — never imports from `@board/web`
- Shared package has zero dependencies on frontend or backend; only peer-depends on `zod`

## Testing Strategy

**Goal:** Maximum coverage across all layers. Every code path that contains logic must have corresponding tests.

### Test Types by Layer

| Layer | Test Type | Tool | Target Coverage |
|-------|-----------|------|-----------------|
| Shared validation schemas | Unit | Vitest | 100% |
| Backend repositories | Integration | Vitest + in-memory SQLite | 95%+ |
| Backend services | Unit | Vitest (mocked repos) | 95%+ |
| Backend controllers | Integration | Vitest + Supertest | 90%+ |
| Backend API routes (e2e) | E2E | Vitest + Supertest | 85%+ |
| Frontend hooks | Unit | Vitest + React Testing Library | 90%+ |
| Frontend components | Unit/Integration | Vitest + React Testing Library | 85%+ |
| Frontend pages (flows) | E2E | Playwright | Critical paths |

### Test File Conventions

- Co-located: `*.test.ts` / `*.test.tsx` next to source files
- E2E tests: `packages/web/e2e/` (Playwright) and `packages/api/tests/e2e/` (Supertest)
- Test utilities/factories: `packages/*/tests/helpers/`

### Key Testing Patterns

**Backend — Repository tests:** Use real SQLite in-memory database per test file. Migrations run in `beforeAll`. Each test uses transactions rolled back in `afterEach` for isolation.

**Backend — Service tests:** Mock repository interfaces with `vi.fn()`. Assert business rules, validation, and error handling without database.

**Backend — Controller/Route tests:** Use Supertest against the Express app with in-memory SQLite. Test full HTTP lifecycle (status codes, headers, body format).

**Frontend — Hook tests:** Use `renderHook` with a wrapper providing `QueryClientProvider` (with `retry: false`). Mock API calls with `msw` (Mock Service Worker).

**Frontend — Component tests:** Use React Testing Library. Render components with necessary providers. Assert DOM state and user interactions. Never test implementation details.

**Frontend — E2E:** Playwright tests against a running dev server with seeded database. Cover critical user flows: login, create board, drag card, invite member.

### Gate Check Commands

| Gate | Command | When |
|------|---------|------|
| Quick | `npm run test -w @board/api -- --run` | After backend-only changes |
| Frontend | `npm run test -w @board/web -- --run` | After frontend-only changes |
| Full | `npm run test -- --run` | Before commit |
| Build | `npm run build && npm run lint && npm run test -- --run --coverage` | Before merge/PR |
| E2E | `npx playwright test` | Before release |
