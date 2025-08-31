import { repo } from '@/lib/repo'
import { TaskInput, IdParam } from '@/lib/schemas'
import { json, notFound, parseJson } from '../../_utils'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const item = await repo.getTask(id)
  if (!item) return notFound('Task not found')
  return json(item)
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const input = await parseJson(req, TaskInput)
  const updated = await repo.updateTask(id, input)
  if (!updated) return notFound('Task not found')
  return json(updated)
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const ok = await repo.deleteTask(id)
  return new Response(null, { status: ok ? 204 : 404 })
}
