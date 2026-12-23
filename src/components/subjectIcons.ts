import { Atom, Cpu, Sigma } from 'lucide-react'
import type { SubjectId } from '../lib/subjects'

export const subjectIcons: Record<SubjectId, typeof Sigma> = {
  math: Sigma,
  physics: Atom,
  informatics: Cpu,
}
