import { repo } from '@/lib/repo'
import { ClientInput, IdParam } from '@/lib/schemas'
import { json, notFound, parseJson } from '../../_utils'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const item = await repo.getClient(id)
  if (!item) return notFound('Client not found')
  return json(item)
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const input = await parseJson(req, ClientInput)
  const updated = await repo.updateClient(id, input)
  if (!updated) return notFound('Client not found')
  return json(updated)
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const ok = await repo.deleteClient(id)
  return new Response(null, { status: ok ? 204 : 404 })
}
