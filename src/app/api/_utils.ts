import { ZodSchema } from 'zod'

export async function parseJson<T>(req: Request, schema: ZodSchema<T>): Promise<T> {
  const body = await req.json().catch(() => null)
  if (!body) throw new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400 })
  const res = schema.safeParse(body)
  if (!res.success) {
    throw new Response(JSON.stringify({ error: 'Validation failed', details: res.error.flatten() }), { status: 400 })
  }
  return res.data
}

export function json(data: any, init: ResponseInit = {}) {
  return new Response(JSON.stringify(data), { ...init, headers: { 'content-type': 'application/json', ...(init.headers || {}) } })
}

export function notFound(msg = 'Not Found') { return new Response(JSON.stringify({ error: msg }), { status: 404, headers: { 'content-type': 'application/json' } }) }

