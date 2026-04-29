import Database from 'better-sqlite3'
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

export function createDatabase(dbPath: string = ':memory:'): Database.Database {
  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  return db
}

export function runMigrations(db: Database.Database): void {
  const migrationPath = join(__dirname, 'migrations', '001_initial.sql')
  const sql = readFileSync(migrationPath, 'utf-8')
  db.exec(sql)
}

export function seedDefaultBoard(db: Database.Database): void {
  const existing = db.prepare('SELECT id FROM boards LIMIT 1').get()
  if (existing) return

  const boardId = crypto.randomUUID()
  const columns = ['To Do', 'In Progress', 'Done']

  const insertBoard = db.prepare('INSERT INTO boards (id, name) VALUES (?, ?)')
  const insertColumn = db.prepare('INSERT INTO columns (id, board_id, name, position) VALUES (?, ?, ?, ?)')

  const seed = db.transaction(() => {
    insertBoard.run(boardId, 'My Board')
    columns.forEach((name, index) => {
      insertColumn.run(crypto.randomUUID(), boardId, name, index)
    })
  })

  seed()
}

let instance: Database.Database | null = null

export function getDatabase(): Database.Database {
  if (!instance) {
    const dbPath = process.env.DATABASE_PATH || 'board.db'
    instance = createDatabase(dbPath)
    runMigrations(instance)
    seedDefaultBoard(instance)
  }
  return instance
}

export function setDatabase(db: Database.Database): void {
  instance = db
}

export function closeDatabase(): void {
  if (instance) {
    instance.close()
    instance = null
  }
}
