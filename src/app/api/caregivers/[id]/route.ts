import { repo } from '@/lib/repo'
import { CaregiverInput, IdParam } from '@/lib/schemas'
import { json, notFound, parseJson } from '../../_utils'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const item = await repo.getCaregiver(id)
  if (!item) return notFound('Caregiver not found')
  return json(item)
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const input = await parseJson(req, CaregiverInput)
  const updated = await repo.updateCaregiver(id, input)
  if (!updated) return notFound('Caregiver not found')
  return json(updated)
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const { id } = IdParam.parse(params)
  const ok = await repo.deleteCaregiver(id)
  return new Response(null, { status: ok ? 204 : 404 })
}
