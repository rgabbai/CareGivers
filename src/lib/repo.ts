import { sheets_v4 } from 'googleapis'
import { getSheets, getSheetIdByTitle, spreadsheetId, withRetry } from './googleSheets'
import { getCache, setCache, invalidatePrefix } from './cache'
import { Caregiver, CaregiverInput, Client, ClientInput, Task, TaskInput, Note, NoteInput } from './schemas'

type Entity = 'Caregivers' | 'Clients' | 'Tasks' | 'Notes'

type EntityConfig<TInput extends object, TOut extends object> = {
  headers: (keyof (TOut & { id: string; createdAt: string; updatedAt: string }))[]
  toRow: (obj: any) => any[]
  fromRow: (row: any[]) => any
}

const fmtDate = (d = new Date()) => d.toISOString()
const genId = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2,8)}`)

const CaregiversCfg: EntityConfig<CaregiverInput, Caregiver> = {
  headers: ['id','name','phone','email','notes','createdAt','updatedAt'],
  toRow: (c: Caregiver) => [c.id, c.name || '', c.phone || '', c.email || '', c.notes || '', c.createdAt, c.updatedAt],
  fromRow: (r: any[]): Caregiver => ({ id: r[0], name: r[1] || '', phone: r[2] || '', email: r[3] || '', notes: r[4] || '', createdAt: r[5] || '', updatedAt: r[6] || '' })
}

const ClientsCfg: EntityConfig<ClientInput, Client> = {
  headers: ['id','name','phone','address','caregiverId','notes','createdAt','updatedAt'],
  toRow: (c: Client) => [c.id, c.name || '', c.phone || '', c.address || '', c.caregiverId || '', c.notes || '', c.createdAt, c.updatedAt],
  fromRow: (r: any[]): Client => ({ id: r[0], name: r[1] || '', phone: r[2] || '', address: r[3] || '', caregiverId: r[4] || '', notes: r[5] || '', createdAt: r[6] || '', updatedAt: r[7] || '' })
}

const TasksCfg: EntityConfig<TaskInput, Task> = {
  headers: ['id','clientId','caregiverId','title','dueDate','status','createdAt','updatedAt'],
  toRow: (t: Task) => [t.id, t.clientId || '', t.caregiverId || '', t.title || '', t.dueDate || '', t.status || 'todo', t.createdAt, t.updatedAt],
  fromRow: (r: any[]): Task => ({ id: r[0], clientId: r[1] || '', caregiverId: r[2] || '', title: r[3] || '', dueDate: r[4] || '', status: (r[5] || 'todo') as Task['status'], createdAt: r[6] || '', updatedAt: r[7] || '' })
}

const NotesCfg: EntityConfig<NoteInput, Note> = {
  headers: ['id','clientId','caregiverId','content','createdAt','updatedAt'],
  toRow: (n: Note) => [n.id, n.clientId || '', n.caregiverId || '', n.content || '', n.createdAt, n.updatedAt],
  fromRow: (r: any[]): Note => ({ id: r[0], clientId: r[1] || '', caregiverId: r[2] || '', content: r[3] || '', createdAt: r[4] || '', updatedAt: r[5] || '' })
}

const cfgMap = {
  Caregivers: CaregiversCfg,
  Clients: ClientsCfg,
  Tasks: TasksCfg,
  Notes: NotesCfg,
} as const

async function ensureHeaders(title: string, cfg: { headers: string[] }) {
  const s = getSheets()
  const range = `${title}!A1:${String.fromCharCode(64 + cfg.headers.length)}1`
  const id = spreadsheetId()
  await withRetry(async () =>
    s.spreadsheets.values.update({
      spreadsheetId: id,
      range,
      valueInputOption: 'RAW',
      requestBody: { values: [cfg.headers as any] },
    })
  )
}

async function getAll<T>(title: Entity): Promise<T[]> {
  const k = `repo:${title}:list`
  const cached = getCache<T[]>(k)
  if (cached) return cached

  const s = getSheets()
  const id = spreadsheetId()
  const cfg = cfgMap[title]
  const range = `${title}!A1:Z`
  const res = await withRetry(() => s.spreadsheets.values.get({ spreadsheetId: id, range }))
  const values = res.data.values || []
  if (!values.length) {
    await ensureHeaders(title, cfg)
    setCache(k, [], 5000)
    return []
  }
  const rows = values.slice(1) // skip header
  const out = rows.filter(r => r && r[0]).map(r => cfg.fromRow(r)) as T[]
  setCache(k, out)
  return out
}

async function getById<T>(title: Entity, idVal: string): Promise<T | null> {
  const k = `repo:${title}:id:${idVal}`
  const cached = getCache<T>(k)
  if (cached) return cached
  const all = await getAll<T>(title)
  const found: any = (all as any[]).find(r => (r as any).id === idVal) || null
  if (found) setCache(k, found)
  return found
}

async function appendRow(title: Entity, values: any[]) {
  const s = getSheets()
  const id = spreadsheetId()
  const range = `${title}!A1`
  await withRetry(() => s.spreadsheets.values.append({
    spreadsheetId: id,
    range,
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [values] },
  }))
}

async function findRowIndexById(title: Entity, idVal: string): Promise<number | null> {
  const s = getSheets()
  const id = spreadsheetId()
  const range = `${title}!A2:A` // skip header
  const res = await withRetry(() => s.spreadsheets.values.get({ spreadsheetId: id, range }))
  const values = res.data.values || []
  const idx = values.findIndex(r => r[0] === idVal)
  if (idx === -1) return null
  return idx + 2 // sheet row number (1-based), including header
}

async function updateRow(title: Entity, rowNumber: number, values: any[]) {
  const s = getSheets()
  const id = spreadsheetId()
  const cfg = cfgMap[title]
  const endCol = String.fromCharCode(64 + cfg.headers.length)
  const range = `${title}!A${rowNumber}:${endCol}${rowNumber}`
  await withRetry(() => s.spreadsheets.values.update({
    spreadsheetId: id,
    range,
    valueInputOption: 'RAW',
    requestBody: { values: [values] },
  }))
}

async function deleteRow(title: Entity, rowNumber: number) {
  const s = getSheets()
  const id = spreadsheetId()
  const sheetId = await getSheetIdByTitle(title)
  await withRetry(() => s.spreadsheets.batchUpdate({
    spreadsheetId: id,
    requestBody: {
      requests: [{
        deleteDimension: {
          range: { sheetId, dimension: 'ROWS', startIndex: rowNumber - 1, endIndex: rowNumber },
        }
      }]
    }
  }))
}

export const repo = {
  async listCaregivers() { return getAll<Caregiver>('Caregivers') },
  async getCaregiver(id: string) { return getById<Caregiver>('Caregivers', id) },
  async createCaregiver(input: CaregiverInput): Promise<Caregiver> {
    const now = fmtDate()
    const obj: Caregiver = { id: genId(), createdAt: now, updatedAt: now, ...input }
    await appendRow('Caregivers', cfgMap.Caregivers.toRow(obj))
    invalidatePrefix('repo:Caregivers')
    return obj
  },
  async updateCaregiver(id: string, input: CaregiverInput): Promise<Caregiver | null> {
    const existing = await this.getCaregiver(id)
    if (!existing) return null
    const obj: Caregiver = { ...existing, ...input, updatedAt: fmtDate() }
    const rowNum = await findRowIndexById('Caregivers', id)
    if (!rowNum) return null
    await updateRow('Caregivers', rowNum, cfgMap.Caregivers.toRow(obj))
    invalidatePrefix('repo:Caregivers')
    return obj
  },
  async deleteCaregiver(id: string): Promise<boolean> {
    const rowNum = await findRowIndexById('Caregivers', id)
    if (!rowNum) return false
    await deleteRow('Caregivers', rowNum)
    invalidatePrefix('repo:Caregivers')
    return true
  },

  async listClients() { return getAll<Client>('Clients') },
  async getClient(id: string) { return getById<Client>('Clients', id) },
  async createClient(input: ClientInput): Promise<Client> {
    const now = fmtDate()
    const obj: Client = { id: genId(), createdAt: now, updatedAt: now, ...input }
    await appendRow('Clients', cfgMap.Clients.toRow(obj))
    invalidatePrefix('repo:Clients')
    return obj
  },
  async updateClient(id: string, input: ClientInput): Promise<Client | null> {
    const existing = await this.getClient(id)
    if (!existing) return null
    const obj: Client = { ...existing, ...input, updatedAt: fmtDate() }
    const rowNum = await findRowIndexById('Clients', id)
    if (!rowNum) return null
    await updateRow('Clients', rowNum, cfgMap.Clients.toRow(obj))
    invalidatePrefix('repo:Clients')
    return obj
  },
  async deleteClient(id: string): Promise<boolean> {
    const rowNum = await findRowIndexById('Clients', id)
    if (!rowNum) return false
    await deleteRow('Clients', rowNum)
    invalidatePrefix('repo:Clients')
    return true
  },

  async listTasks() { return getAll<Task>('Tasks') },
  async getTask(id: string) { return getById<Task>('Tasks', id) },
  async createTask(input: TaskInput): Promise<Task> {
    const now = fmtDate()
    const obj: Task = { id: genId(), createdAt: now, updatedAt: now, status: 'todo', ...input }
    await appendRow('Tasks', cfgMap.Tasks.toRow(obj))
    invalidatePrefix('repo:Tasks')
    return obj
  },
  async updateTask(id: string, input: TaskInput): Promise<Task | null> {
    const existing = await this.getTask(id)
    if (!existing) return null
    const obj: Task = { ...existing, ...input, updatedAt: fmtDate() }
    const rowNum = await findRowIndexById('Tasks', id)
    if (!rowNum) return null
    await updateRow('Tasks', rowNum, cfgMap.Tasks.toRow(obj))
    invalidatePrefix('repo:Tasks')
    return obj
  },
  async deleteTask(id: string): Promise<boolean> {
    const rowNum = await findRowIndexById('Tasks', id)
    if (!rowNum) return false
    await deleteRow('Tasks', rowNum)
    invalidatePrefix('repo:Tasks')
    return true
  },

  async listNotes() { return getAll<Note>('Notes') },
  async getNote(id: string) { return getById<Note>('Notes', id) },
  async createNote(input: NoteInput): Promise<Note> {
    const now = fmtDate()
    const obj: Note = { id: genId(), createdAt: now, updatedAt: now, ...input }
    await appendRow('Notes', cfgMap.Notes.toRow(obj))
    invalidatePrefix('repo:Notes')
    return obj
  },
  async updateNote(id: string, input: NoteInput): Promise<Note | null> {
    const existing = await this.getNote(id)
    if (!existing) return null
    const obj: Note = { ...existing, ...input, updatedAt: fmtDate() }
    const rowNum = await findRowIndexById('Notes', id)
    if (!rowNum) return null
    await updateRow('Notes', rowNum, cfgMap.Notes.toRow(obj))
    invalidatePrefix('repo:Notes')
    return obj
  },
  async deleteNote(id: string): Promise<boolean> {
    const rowNum = await findRowIndexById('Notes', id)
    if (!rowNum) return false
    await deleteRow('Notes', rowNum)
    invalidatePrefix('repo:Notes')
    return true
  },
}

export type { Entity }

