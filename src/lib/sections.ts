import type { Task } from '../content/schema'

export type SectionPointSpec = {
  edge: [string, string]
  t: number
  name: string
}

export type SectionPreset = {
  figure: string
  vertices?: string[]
  points?: SectionPointSpec[]
  reason?: string
  kindTxt?: string
  taskText?: string
  given?: { name: string; desc: string }[]
  level?: number
  autoSolve?: boolean
  showSection?: boolean
  taskNo?: number
}

export function getSectionPreset(task: Task | null | undefined): SectionPreset | null {
  if (!task?.sectionPreset) return null
  const raw = task.sectionPreset as Partial<SectionPreset>
  if (typeof raw.figure !== 'string' || raw.figure.length === 0) return null
  return raw as SectionPreset
}
