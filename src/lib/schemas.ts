import { z } from 'zod'

const id = z.string().min(1)
const optString = z.string().optional().nullable().transform(v => v ?? undefined)

export const CaregiverInput = z.object({
  name: z.string().min(1),
  phone: optString,
  email: optString,
  notes: optString,
})
export type CaregiverInput = z.infer<typeof CaregiverInput>
export type Caregiver = CaregiverInput & { id: string; createdAt: string; updatedAt: string }

export const ClientInput = z.object({
  name: z.string().min(1),
  phone: optString,
  address: optString,
  caregiverId: optString,
  notes: optString,
})
export type ClientInput = z.infer<typeof ClientInput>
export type Client = ClientInput & { id: string; createdAt: string; updatedAt: string }

export const TaskInput = z.object({
  clientId: optString,
  caregiverId: optString,
  title: z.string().min(1),
  dueDate: optString, // ISO date
  status: z.enum(['todo', 'in_progress', 'done']).default('todo'),
})
export type TaskInput = z.infer<typeof TaskInput>
export type Task = TaskInput & { id: string; createdAt: string; updatedAt: string }

export const NoteInput = z.object({
  clientId: optString,
  caregiverId: optString,
  content: z.string().min(1),
})
export type NoteInput = z.infer<typeof NoteInput>
export type Note = NoteInput & { id: string; createdAt: string; updatedAt: string }

export const IdParam = z.object({ id })

