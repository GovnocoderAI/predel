import { useEffect, useState } from 'react'
import type { SubjectPack } from '../content/schema'
import type { SubjectId } from './subjects'
import { loadSubjectPack } from './content'

type PackState = {
  pack: SubjectPack | null
  loading: boolean
  error: string | null
}

export function useSubjectPack(subject: SubjectId): PackState {
  const [state, setState] = useState<PackState>({ pack: null, loading: true, error: null })

  useEffect(() => {
    let alive = true
    setState({ pack: null, loading: true, error: null })
    loadSubjectPack(subject)
      .then((pack) => {
        if (alive) setState({ pack, loading: false, error: null })
      })
      .catch((error: unknown) => {
        if (alive) {
          setState({ pack: null, loading: false, error: error instanceof Error ? error.message : 'Не удалось загрузить контент' })
        }
      })
    return () => {
      alive = false
    }
  }, [subject])

  return state
}
