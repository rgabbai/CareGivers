"use client"
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

type Caregiver = { id: string; name: string; phone?: string; email?: string; notes?: string }
type Client = { id: string; name: string; phone?: string; address?: string; caregiverId?: string; notes?: string }
type Task = { id: string; clientId?: string; caregiverId?: string; title: string; dueDate?: string; status: string }
type Note = { id: string; clientId?: string; caregiverId?: string; content: string }

const tabs = ['Caregivers','Clients','Tasks','Notes'] as const
type Tab = typeof tabs[number]

function useApi<T>(url: string) {
  return useQuery<T[]>({
    queryKey: [url],
    queryFn: async () => {
      const res = await fetch(url)
      if (!res.ok) throw new Error('Failed to fetch')
      return res.json()
    },
    retry: (failureCount, error: any) => {
      if (error?.status === 404) return false
      return failureCount < 3
    },
  })
}

export default function Home() {
  const [tab, setTab] = useState<Tab>('Caregivers')
  return (
    <div className="space-y-6">
      <nav className="flex gap-2">
        {tabs.map(t => (
          <button key={t} className={`btn ${t===tab? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab(t)}>{t}</button>
        ))}
      </nav>
      {tab === 'Caregivers' && <CaregiversSection />}
      {tab === 'Clients' && <ClientsSection />}
      {tab === 'Tasks' && <TasksSection />}
      {tab === 'Notes' && <NotesSection />}
    </div>
  )
}

function CaregiversSection() {
  const qc = useQueryClient()
  const { data } = useApi<Caregiver>('/api/caregivers')
  const [form, setForm] = useState({ name: '', phone: '', email: '', skill: '' })
  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/caregivers', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...form, phone: form.phone||undefined, email: form.email||undefined, skill: form.skill||undefined }) })
      if (!res.ok) throw new Error('Create failed')
      return res.json()
    },
    onSuccess: () => { setForm({ name: '', phone: '', email: '', skill: '' }); qc.invalidateQueries({ queryKey: ['/api/caregivers'] }) }
  })
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="card p-4">
        <h2 className="font-semibold mb-4">Add Caregiver</h2>
        <FormRow label="Name"><input className="input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} /></FormRow>
        <FormRow label="Phone"><input className="input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} /></FormRow>
        <FormRow label="Email"><input className="input" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} /></FormRow>
        <FormRow label="Skill"><input className="input" value={form.skill} onChange={e=>setForm({...form,skill:e.target.value})} /></FormRow>
        <button className="btn-primary" onClick={()=>create.mutate()} disabled={!form.name}>Create</button>
      </div>
      <ListCard title="Caregivers" headers={["Name","Phone","Email","Skill"]} rows={(data||[]).map(c=>[c.name,c.phone||'-',c.email||'-',c.skill||'-'])} />
    </div>
  )
}

function ClientsSection() {
  const qc = useQueryClient()
  const { data } = useApi<Client>('/api/clients')
  const caregivers = useApi<Caregiver>('/api/caregivers').data || []
  const [form, setForm] = useState({ name: '', phone: '', address: '', caregiverId: '', skill: '' })
  const create = useMutation({
    mutationFn: async () => {
      const body: any = { ...form }
      for (const k of Object.keys(body)) if (!body[k]) delete body[k]
      const res = await fetch('/api/clients', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      if (!res.ok) throw new Error('Create failed')
      return res.json()
    },
    onSuccess: () => { setForm({ name: '', phone: '', address: '', caregiverId: '', skill: '' }); qc.invalidateQueries({ queryKey: ['/api/clients'] }) }
  })
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="card p-4">
        <h2 className="font-semibold mb-4">Add Client</h2>
        <FormRow label="Name"><input className="input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} /></FormRow>
        <FormRow label="Phone"><input className="input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} /></FormRow>
        <FormRow label="Address"><input className="input" value={form.address} onChange={e=>setForm({...form,address:e.target.value})} /></FormRow>
        <FormRow label="Caregiver">
          <select className="input" value={form.caregiverId} onChange={e=>setForm({...form,caregiverId:e.target.value})}>
            <option value="">Unassigned</option>
            {caregivers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </FormRow>
        <FormRow label="skill"><input className="input" value={form.skill} onChange={e=>setForm({...form,skill:e.target.value})} /></FormRow>
        <button className="btn-primary" onClick={()=>create.mutate()} disabled={!form.name}>Create</button>
      </div>
      <ListCard title="Clients" headers={["Name","Phone","Address","Caregiver","skill"]} rows={(data||[]).map(c=>[c.name,c.phone||'-',c.address||'-', (caregivers.find(g=>g.id===c.caregiverId)?.name)||'-', c.skill||'-'])} />
    </div>
  )
}

function TasksSection() {
  const qc = useQueryClient()
  const { data } = useApi<Task>('/api/tasks')
  const caregivers = useApi<Caregiver>('/api/caregivers').data || []
  const clients = useApi<Client>('/api/clients').data || []
  const [form, setForm] = useState({ title: '', dueDate: '', caregiverId: '', clientId: '', status: 'todo' })
  const create = useMutation({
    mutationFn: async () => {
      const body: any = { ...form }
      for (const k of Object.keys(body)) if (!body[k]) delete body[k]
      const res = await fetch('/api/tasks', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      if (!res.ok) throw new Error('Create failed')
      return res.json()
    },
    onSuccess: () => { setForm({ title: '', dueDate: '', caregiverId: '', clientId: '', status: 'todo' }); qc.invalidateQueries({ queryKey: ['/api/tasks'] }) }
  })
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="card p-4">
        <h2 className="font-semibold mb-4">Add Task</h2>
        <FormRow label="Title"><input className="input" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} /></FormRow>
        <FormRow label="Due Date"><input type="date" className="input" value={form.dueDate} onChange={e=>setForm({...form,dueDate:e.target.value})} /></FormRow>
        <FormRow label="Caregiver">
          <select className="input" value={form.caregiverId} onChange={e=>setForm({...form,caregiverId:e.target.value})}>
            <option value="">Unassigned</option>
            {caregivers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </FormRow>
        <FormRow label="Client">
          <select className="input" value={form.clientId} onChange={e=>setForm({...form,clientId:e.target.value})}>
            <option value="">Unassigned</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </FormRow>
        <FormRow label="Status">
          <select className="input" value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>
            <option value="todo">Todo</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </FormRow>
        <button className="btn-primary" onClick={()=>create.mutate()} disabled={!form.title}>Create</button>
      </div>
      <ListCard title="Tasks" headers={["Title","Client","Caregiver","Due","Status"]} rows={(data||[]).map(t=>[t.title, (clients.find(c=>c.id===t.clientId)?.name)||'-', (caregivers.find(g=>g.id===t.caregiverId)?.name)||'-', t.dueDate||'-', t.status])} />
    </div>
  )
}

function NotesSection() {
  const qc = useQueryClient()
  const { data } = useApi<Note>('/api/notes')
  const caregivers = useApi<Caregiver>('/api/caregivers').data || []
  const clients = useApi<Client>('/api/clients').data || []
  const [form, setForm] = useState({ content: '', caregiverId: '', clientId: '' })
  const create = useMutation({
    mutationFn: async () => {
      const body: any = { ...form }
      for (const k of Object.keys(body)) if (!body[k]) delete body[k]
      const res = await fetch('/api/notes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      if (!res.ok) throw new Error('Create failed')
      return res.json()
    },
    onSuccess: () => { setForm({ content: '', caregiverId: '', clientId: '' }); qc.invalidateQueries({ queryKey: ['/api/notes'] }) }
  })
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="card p-4">
        <h2 className="font-semibold mb-4">Add Note</h2>
        <FormRow label="Content"><textarea className="input" value={form.content} onChange={e=>setForm({...form,content:e.target.value})} /></FormRow>
        <FormRow label="Caregiver">
          <select className="input" value={form.caregiverId} onChange={e=>setForm({...form,caregiverId:e.target.value})}>
            <option value="">Unassigned</option>
            {caregivers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </FormRow>
        <FormRow label="Client">
          <select className="input" value={form.clientId} onChange={e=>setForm({...form,clientId:e.target.value})}>
            <option value="">Unassigned</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </FormRow>
        <button className="btn-primary" onClick={()=>create.mutate()} disabled={!form.content}>Create</button>
      </div>
      <ListCard title="Notes" headers={["Content","Client","Caregiver"]} rows={(data||[]).map(n=>[n.content, (clients.find(c=>c.id===n.clientId)?.name)||'-', (caregivers.find(g=>g.id===n.caregiverId)?.name)||'-'])} />
    </div>
  )
}

function ListCard({ title, headers, rows }: { title: string; headers: string[]; rows: (string | number)[][] }) {
  return (
    <div className="card p-4 overflow-auto">
      <h2 className="font-semibold mb-4">{title}</h2>
      <table className="min-w-full text-sm">
        <thead>
          <tr className="text-left border-b">
            {headers.map(h => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b last:border-0">
              {r.map((c, j) => <td key={j} className="py-2 pr-4">{String(c)}</td>)}
            </tr>
          ))}
          {!rows.length && <tr><td className="py-2 text-gray-500">No data</td></tr>}
        </tbody>
      </table>
    </div>
  )
}

function FormRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="label mb-3">
      <div className="mb-1">{label}</div>
      {children}
    </label>
  )
}

