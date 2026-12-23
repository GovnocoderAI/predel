import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SubjectId } from '../lib/subjects'
import {
  makeId,
  type Attempt,
  type AttemptAnswer,
  type SavedVariant,
  type VariantMode,
} from '../lib/variants'

type VariantsState = {
  variants: SavedVariant[]
  attempts: Attempt[]
  activeAttemptId: string | null
  saveVariant: (input: {
    subject: SubjectId
    name: string
    taskIds: string[]
    durationMinutes: number
    mode: VariantMode
  }) => string
  deleteVariant: (id: string) => void
  startAttempt: (input: {
    subject: SubjectId
    name: string
    taskIds: string[]
    durationMinutes: number
    variantId?: string
  }) => string
  updateAnswer: (attemptId: string, taskId: string, patch: Partial<AttemptAnswer>) => void
  setCurrent: (attemptId: string, index: number) => void
  toggleFlag: (attemptId: string, taskId: string) => void
  finishAttempt: (attemptId: string) => void
  deleteAttempt: (id: string) => void
}

const VARIANTS_LIMIT = 40
const ATTEMPTS_LIMIT = 40

function isSubject(value: unknown): value is SubjectId {
  return value === 'math' || value === 'physics' || value === 'informatics'
}

export const useVariants = create<VariantsState>()(
  persist(
    (set) => ({
      variants: [],
      attempts: [],
      activeAttemptId: null,
      saveVariant: (input) => {
        if (input.taskIds.length === 0) return ''
        const id = makeId('v')
        const variant: SavedVariant = {
          id,
          subject: input.subject,
          name: input.name.trim() || 'Вариант',
          taskIds: [...input.taskIds],
          createdAt: Date.now(),
          durationMinutes: input.durationMinutes,
          mode: input.mode,
        }
        set((state) => ({ variants: [variant, ...state.variants].slice(0, VARIANTS_LIMIT) }))
        return id
      },
      deleteVariant: (id) => set((state) => ({ variants: state.variants.filter((variant) => variant.id !== id) })),
      startAttempt: (input) => {
        const id = makeId('a')
        const attempt: Attempt = {
          id,
          subject: input.subject,
          name: input.name.trim() || 'Тренировочный вариант',
          taskIds: [...input.taskIds],
          startedAt: Date.now(),
          durationMinutes: input.durationMinutes,
          status: 'in_progress',
          answers: {},
          current: 0,
          variantId: input.variantId,
        }
        set((state) => ({
          attempts: [attempt, ...state.attempts].slice(0, ATTEMPTS_LIMIT),
          activeAttemptId: id,
        }))
        return id
      },
      updateAnswer: (attemptId, taskId, patch) =>
        set((state) => ({
          attempts: state.attempts.map((attempt) => {
            if (attempt.id !== attemptId) return attempt
            const previous = attempt.answers[taskId] ?? {}
            return { ...attempt, answers: { ...attempt.answers, [taskId]: { ...previous, ...patch } } }
          }),
        })),
      setCurrent: (attemptId, index) =>
        set((state) => ({
          attempts: state.attempts.map((attempt) =>
            attempt.id === attemptId
              ? { ...attempt, current: Math.max(0, Math.min(attempt.taskIds.length - 1, index)) }
              : attempt,
          ),
        })),
      toggleFlag: (attemptId, taskId) =>
        set((state) => ({
          attempts: state.attempts.map((attempt) => {
            if (attempt.id !== attemptId) return attempt
            const previous = attempt.answers[taskId] ?? {}
            return { ...attempt, answers: { ...attempt.answers, [taskId]: { ...previous, flagged: !previous.flagged } } }
          }),
        })),
      finishAttempt: (attemptId) =>
        set((state) => {
          let finished = false
          const attempts = state.attempts.map((attempt) => {
            if (attempt.id !== attemptId || attempt.status === 'finished') return attempt
            finished = true
            return { ...attempt, status: 'finished' as const, finishedAt: Date.now() }
          })
          return {
            attempts,
            activeAttemptId: state.activeAttemptId === attemptId && finished ? null : state.activeAttemptId,
          }
        }),
      deleteAttempt: (id) =>
        set((state) => ({
          attempts: state.attempts.filter((attempt) => attempt.id !== id),
          activeAttemptId: state.activeAttemptId === id ? null : state.activeAttemptId,
        })),
    }),
    {
      name: 'predel-variants',
      version: 1,
      partialize: (state) => ({
        variants: state.variants,
        attempts: state.attempts,
        activeAttemptId: state.activeAttemptId,
      }),
      merge: (persisted, current) => {
        const raw = (persisted ?? {}) as Partial<VariantsState>
        const variants = Array.isArray(raw.variants)
          ? raw.variants.filter(
              (variant): variant is SavedVariant =>
                Boolean(variant) &&
                typeof variant.id === 'string' &&
                isSubject(variant.subject) &&
                Array.isArray(variant.taskIds),
            )
          : []
        const attempts = Array.isArray(raw.attempts)
          ? raw.attempts.filter(
              (attempt): attempt is Attempt =>
                Boolean(attempt) &&
                typeof attempt.id === 'string' &&
                isSubject(attempt.subject) &&
                Array.isArray(attempt.taskIds) &&
                (attempt.status === 'in_progress' || attempt.status === 'finished'),
            )
          : []
        const activeAttemptId =
          typeof raw.activeAttemptId === 'string' &&
          attempts.some((attempt) => attempt.id === raw.activeAttemptId && attempt.status === 'in_progress')
            ? raw.activeAttemptId
            : null
        return { ...current, variants, attempts, activeAttemptId }
      },
    },
  ),
)
