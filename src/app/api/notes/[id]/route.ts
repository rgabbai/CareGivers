import { repo } from '@/lib/repo'
import { NoteInput, IdParam } from '@/lib/schemas'
import { json, notFound, parseJson } from '../../_utils'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const item = await repo.getNote(id)
  if (!item) return notFound('Note not found')
  return json(item)
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const input = await parseJson(req, NoteInput)
  const updated = await repo.updateNote(id, input)
  if (!updated) return notFound('Note not found')
  return json(updated)
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const ok = await repo.deleteNote(id)
  return new Response(null, { status: ok ? 204 : 404 })
}
