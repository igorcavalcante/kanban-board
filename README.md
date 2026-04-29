# 🗂️ Kanban Board

Uma aplicação de quadro Kanban completa com drag-and-drop, construída com TypeScript em uma arquitetura monorepo.

![Node](https://img.shields.io/badge/Node-%3E%3D20-green)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue)
![Tests](https://img.shields.io/badge/Tests-116%20passing-brightgreen)

## ✨ Features

- **Criação de cards** — Adicione cards na coluna "To Do"
- **Movimentação sequencial** — Arraste cards entre colunas adjacentes (To Do ↔ In Progress ↔ Done)
- **Exclusão com confirmação** — Delete cards com confirmação inline
- **Drag and Drop** — Interface intuitiva com @dnd-kit
- **Atualizações otimistas** — Feedback visual instantâneo com rollback em caso de erro
- **Tema Catppuccin Mocha** — Dark theme com acentos pastel

## 🛠️ Tech Stack

| Camada | Tecnologias |
|--------|-------------|
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, React Router 6, TanStack React Query 5, @dnd-kit |
| **Backend** | Node.js, Express 4, better-sqlite3, Zod |
| **Shared** | TypeScript 5.5, validações Zod, tipos compartilhados |
| **Testes** | Vitest, Testing Library, MSW, Supertest |

## 📁 Estrutura do Projeto

```
board/
├── packages/
│   ├── shared/          # Tipos, schemas de validação e constantes
│   │   └── src/
│   │       ├── types/        # Board, Column, Card, ApiResponse
│   │       ├── validation/   # Zod schemas (card, board)
│   │       └── constants/    # Limites e defaults
│   ├── api/             # Backend Express + SQLite
│   │   └── src/
│   │       ├── database/     # Migrations e conexão SQLite
│   │       ├── repositories/ # Data access layer
│   │       ├── services/     # Lógica de negócio
│   │       ├── controllers/  # Request handlers
│   │       ├── routes/       # Express routes
│   │       └── middleware/   # Error handler
│   └── web/             # Frontend React + Vite
│       └── src/
│           ├── features/board/
│           │   ├── components/dnd/  # Drag-and-drop components
│           │   ├── hooks/           # React Query hooks
│           │   └── pages/           # BoardPage
│           ├── lib/          # API client
│           └── styles/       # Tailwind + CSS custom classes
├── package.json          # Workspace root
├── vitest.workspace.ts   # Configuração de testes unificada
└── tsconfig.base.json    # TypeScript base config
```

## 📋 Pré-requisitos

- **Node.js** ≥ 20.0.0
- **npm** ≥ 9.0.0

## 🚀 Instalação

```bash
# Clone o repositório
git clone <repo-url>
cd board

# Instale todas as dependências (workspaces)
npm install
```

## 💻 Desenvolvimento

```bash
# Inicie o backend (porta 3001)
npm run dev:api

# Inicie o frontend (porta 5173, proxy para API)
npm run dev:web
```

O frontend faz proxy de `/api` para `http://localhost:3001` automaticamente via Vite.

## 🧪 Testes

```bash
# Executa todos os testes (116 testes em 13 arquivos)
npm test

# Testes em modo watch
npm run test:watch

# Testes com cobertura
npm run test:coverage
```

### Distribuição de testes

| Pacote | Testes | Foco |
|--------|--------|------|
| `@board/shared` | 21 | Validações Zod |
| `@board/api` | 66 | Repository, Service, Routes (integration) |
| `@board/web` | 29 | Hooks, Components, DnD interactions |

## 🔌 API Endpoints

Base URL: `http://localhost:3001/api`

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| `GET` | `/boards/default` | Retorna o board padrão com colunas e cards |
| `GET` | `/boards/:id` | Retorna um board por ID |
| `POST` | `/boards/:boardId/cards` | Cria um card (apenas na coluna "To Do") |
| `PATCH` | `/cards/:id/move` | Move um card para coluna adjacente |
| `DELETE` | `/cards/:id` | Remove um card |
| `GET` | `/boards/:boardId/columns/:columnId/cards` | Lista cards de uma coluna |

### Exemplos

```bash
# Criar um card
curl -X POST http://localhost:3001/api/boards/default/cards \
  -H "Content-Type: application/json" \
  -d '{"title": "Minha tarefa", "description": "Descrição opcional"}'

# Mover um card para coluna adjacente
curl -X PATCH http://localhost:3001/api/cards/<card-id>/move \
  -H "Content-Type: application/json" \
  -d '{"targetColumnId": "<column-id>"}'

# Deletar um card
curl -X DELETE http://localhost:3001/api/cards/<card-id>
```

## 🎨 Design System

O projeto utiliza o tema **Catppuccin Mocha** com tokens customizados no Tailwind:

- **Fonte:** Quicksand (Google Fonts)
- **Background:** `ctp-base` (#1e1e2e)
- **Cards:** `ctp-surface0` (#313244) com bordas `ctp-surface1`
- **Texto:** `ctp-text` (#cdd6f4)
- **Acentos por coluna:**
  - To Do → `ctp-peach` (#fab387)
  - In Progress → `ctp-mauve` (#cba6f7)
  - Done → `ctp-green` (#a6e3a1)
- **Título:** Gradiente rosewater → pink → mauve

## 🏗️ Build

```bash
# Build de produção (todos os pacotes)
npm run build
```

## 📐 Arquitetura

O projeto segue uma arquitetura em camadas:

```
Frontend (React)  →  API Client  →  Express Routes  →  Controllers  →  Services  →  Repositories  →  SQLite
```

- **Repository Pattern** — Abstração de acesso a dados com interfaces
- **Service Layer** — Regras de negócio (adjacência, validações)
- **Optimistic Updates** — Frontend atualiza UI imediatamente, faz rollback em caso de erro
- **Shared Package** — Tipos e validações compartilhados entre frontend e backend

## 📄 Licença

MIT
