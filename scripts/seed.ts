import { getSheets, spreadsheetId, withRetry } from '../src/lib/googleSheets'
import { repo } from '../src/lib/repo'

async function ensureSheet(title: string, headers: string[]) {
  const sheets = getSheets()
  const id = spreadsheetId()
  const meta = await withRetry(() => sheets.spreadsheets.get({ spreadsheetId: id }))
  const exists = meta.data.sheets?.some(s => s.properties?.title === title)
  if (!exists) {
    await withRetry(() => sheets.spreadsheets.batchUpdate({ spreadsheetId: id, requestBody: { requests: [{ addSheet: { properties: { title } } }] } }))
  }
  // Set headers at A1
  await withRetry(() => sheets.spreadsheets.values.update({ spreadsheetId: id, range: `${title}!A1:${String.fromCharCode(64 + headers.length)}1`, valueInputOption: 'RAW', requestBody: { values: [headers] } }))
}

async function main() {
  if (!process.env.GOOGLE_CLIENT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY || !process.env.GOOGLE_SHEETS_SPREADSHEET_ID) {
    console.error('Missing required env vars. See .env.example')
    process.exit(1)
  }

  await ensureSheet('Caregivers', ['id','name','phone','email','notes','createdAt','updatedAt'])
  await ensureSheet('Clients', ['id','name','phone','address','caregiverId','notes','createdAt','updatedAt'])
  await ensureSheet('Tasks', ['id','clientId','caregiverId','title','dueDate','status','createdAt','updatedAt'])
  await ensureSheet('Notes', ['id','clientId','caregiverId','content','createdAt','updatedAt'])

  // Add sample data
  const cg = await repo.createCaregiver({ name: 'Alice Johnson', email: 'alice@example.com', phone: '555-1000', notes: 'Full-time' })
  const cg2 = await repo.createCaregiver({ name: 'Bob Smith', phone: '555-2000' })
  const client = await repo.createClient({ name: 'Evelyn Hart', phone: '555-3000', address: '123 Main St', caregiverId: cg.id })
  await repo.createTask({ title: 'Morning check-in', caregiverId: cg.id, clientId: client.id, dueDate: new Date().toISOString().slice(0,10), status: 'todo' })
  await repo.createNote({ content: 'Client feeling better today', caregiverId: cg.id, clientId: client.id })
  await repo.createTask({ title: 'Pick up medication', caregiverId: cg2.id, clientId: client.id, status: 'in_progress' })

  console.log('Seeded sample data')
}

main().catch(err => { console.error(err); process.exit(1) })
