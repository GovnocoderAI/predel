import { z } from 'zod'
import { SUBJECTS } from '../lib/subjects'

export const SubjectIdSchema = z.enum(['math', 'physics', 'informatics'])

const TaskIdSchema = z
  .string()
  .regex(/^(math|phys|inf)-\d{2}-\d{2}$/, 'Идентификатор задачи: math-01-01, phys-07-02 или inf-27-01')

const NumericAnswerSchema = z.object({
  kind: z.literal('numeric'),
  value: z.number().finite(),
  tolerance: z.number().nonnegative().max(1).optional(),
  unit: z.string().min(1).optional(),
})

const TextAnswerSchema = z.object({
  kind: z.literal('text'),
  accepted: z.array(z.string().min(1)).min(1),
  caseSensitive: z.boolean().optional(),
  ignoreSpaces: z.boolean().optional(),
})

const SequenceAnswerSchema = z.object({
  kind: z.literal('sequence'),
  accepted: z.array(z.string().min(1)).min(1),
  compact: z.boolean().optional(),
  caseSensitive: z.boolean().optional(),
})

const ChoiceAnswerSchema = z
  .object({
    kind: z.literal('choice'),
    options: z.array(z.object({ value: z.string().min(1), label: z.string().min(1) })).min(2),
    correct: z.array(z.string().min(1)).min(1),
    multi: z.boolean().optional(),
  })
  .superRefine((answer, ctx) => {
    const values = new Set(answer.options.map((option) => option.value))
    if (values.size !== answer.options.length) {
      ctx.addIssue({ code: 'custom', message: 'Значения вариантов ответа должны быть уникальны', path: ['options'] })
    }
    if (new Set(answer.correct).size !== answer.correct.length) {
      ctx.addIssue({ code: 'custom', message: 'Правильные варианты не должны повторяться', path: ['correct'] })
    }
    for (const value of answer.correct) {
      if (!values.has(value)) {
        ctx.addIssue({ code: 'custom', message: `Правильного варианта «${value}» нет среди options`, path: ['correct'] })
      }
    }
    if (!answer.multi && answer.correct.length !== 1) {
      ctx.addIssue({ code: 'custom', message: 'Для одиночного выбора должен быть ровно один правильный вариант', path: ['correct'] })
    }
  })

const CriterionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(3),
  points: z.number().int().nonnegative(),
})

const DetailedAnswerSchema = z
  .object({
    kind: z.literal('detailed'),
    maxScore: z.number().int().positive(),
    criteria: z.array(CriterionSchema).min(1),
    reference: z.string().min(1),
  })
  .superRefine((answer, ctx) => {
    const ids = new Set<string>()
    for (const criterion of answer.criteria) {
      if (ids.has(criterion.id)) {
        ctx.addIssue({ code: 'custom', message: `Критерий «${criterion.id}» повторяется`, path: ['criteria'] })
      }
      ids.add(criterion.id)
    }
    const sum = answer.criteria.reduce((acc, criterion) => acc + criterion.points, 0)
    if (sum !== answer.maxScore) {
      ctx.addIssue({
        code: 'custom',
        message: `Сумма баллов критериев (${sum}) не совпадает с maxScore (${answer.maxScore})`,
        path: ['criteria'],
      })
    }
  })

export const AnswerSpecSchema = z.discriminatedUnion('kind', [
  NumericAnswerSchema,
  TextAnswerSchema,
  SequenceAnswerSchema,
  ChoiceAnswerSchema,
  DetailedAnswerSchema,
])

export const SolutionStepSchema = z.object({
  title: z.string().min(3).max(160),
  content: z.string().min(2),
})

export const SourceSchema = z.object({
  label: z.string().min(2),
  url: z.string().url().optional(),
})

export const TaskSchema = z.object({
  id: TaskIdSchema,
  subject: SubjectIdSchema,
  number: z.number().int().positive(),
  topic: z.string().min(2),
  title: z.string().min(3).max(140),
  statement: z.string().min(10),
  answer: AnswerSpecSchema,
  solution: z.array(SolutionStepSchema).min(1),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  source: SourceSchema,
  year: z.number().int().min(2000).max(2100),
  tags: z.array(z.string().min(1)).default([]),
  figure: z.string().min(1).optional(),
  sectionPreset: z.record(z.string(), z.unknown()).optional(),
  methodIds: z.array(z.string().min(1)).default([]),
  hint: z.string().min(2).optional(),
})

export const MethodSchema = z.object({
  id: z.string().regex(/^(math|physics|informatics)-[a-z0-9-]+$/, 'Идентификатор метода: math-planimetry'),
  subject: SubjectIdSchema,
  title: z.string().min(4).max(140),
  summary: z.string().min(10).max(400),
  examNumbers: z.array(z.number().int().positive()).min(1),
  readMinutes: z.number().int().min(1).max(180),
  theory: z.string().min(20),
  algorithm: z.array(z.string().min(4)).min(1),
  example: z.string().min(20),
  mistakes: z.array(z.string().min(4)).default([]),
  relatedTaskIds: z.array(z.string().min(1)).default([]),
})

export const SubjectPackSchema = z
  .object({
    subject: SubjectIdSchema,
    tasks: z.array(TaskSchema).min(1),
    methods: z.array(MethodSchema).default([]),
  })
  .superRefine((pack, ctx) => {
    const config = SUBJECTS[pack.subject]
    const prefix = pack.subject === 'math' ? 'math' : pack.subject === 'physics' ? 'phys' : 'inf'
    const ids = new Set<string>()
    const methodIds = new Set<string>()

    pack.tasks.forEach((task, index) => {
      if (task.subject !== pack.subject) {
        ctx.addIssue({ code: 'custom', message: `Задача ${task.id} лежит не в своём пакете`, path: ['tasks', index, 'subject'] })
      }
      if (!task.id.startsWith(`${prefix}-`)) {
        ctx.addIssue({ code: 'custom', message: `Префикс ${task.id} не совпадает с предметом ${pack.subject}`, path: ['tasks', index, 'id'] })
      }
      if (ids.has(task.id)) {
        ctx.addIssue({ code: 'custom', message: `Идентификатор ${task.id} повторяется`, path: ['tasks', index, 'id'] })
      }
      ids.add(task.id)
      const examNumber = config.numbers.find((item) => item.number === task.number)
      if (!examNumber) {
        ctx.addIssue({
          code: 'custom',
          message: `Задачи ${task.id}: номера ${task.number} нет в структуре ${pack.subject}`,
          path: ['tasks', index, 'number'],
        })
        return
      }
      const expectsDetailed = examNumber.answerMode === 'detailed'
      const isDetailed = task.answer.kind === 'detailed'
      if (expectsDetailed !== isDetailed) {
        ctx.addIssue({
          code: 'custom',
          message: `Задача ${task.id}: формат ответа не совпадает со спецификацией номера ${task.number}`,
          path: ['tasks', index, 'answer', 'kind'],
        })
      }
      if (isDetailed && task.answer.kind === 'detailed' && task.answer.maxScore !== examNumber.maxScore) {
        ctx.addIssue({
          code: 'custom',
          message: `Задача ${task.id}: maxScore должен быть ${examNumber.maxScore}`,
          path: ['tasks', index, 'answer', 'maxScore'],
        })
      }
    })

    pack.methods.forEach((method, index) => {
      if (method.subject !== pack.subject) {
        ctx.addIssue({ code: 'custom', message: `Метод ${method.id} лежит не в своём пакете`, path: ['methods', index, 'subject'] })
      }
      if (methodIds.has(method.id)) {
        ctx.addIssue({ code: 'custom', message: `Идентификатор метода ${method.id} повторяется`, path: ['methods', index, 'id'] })
      }
      methodIds.add(method.id)
      for (const number of method.examNumbers) {
        if (!config.numbers.some((item) => item.number === number)) {
          ctx.addIssue({
            code: 'custom',
            message: `Метод ${method.id}: номера ${number} нет в структуре ${pack.subject}`,
            path: ['methods', index, 'examNumbers'],
          })
        }
      }
    })

    pack.tasks.forEach((task, index) => {
      for (const methodId of task.methodIds) {
        if (!methodIds.has(methodId)) {
          ctx.addIssue({
            code: 'custom',
            message: `Задача ${task.id} ссылается на неизвестный метод ${methodId}`,
            path: ['tasks', index, 'methodIds'],
          })
        }
      }
    })
  })

export type AnswerSpec = z.infer<typeof AnswerSpecSchema>
export type NumericAnswer = z.infer<typeof NumericAnswerSchema>
export type TextAnswer = z.infer<typeof TextAnswerSchema>
export type SequenceAnswer = z.infer<typeof SequenceAnswerSchema>
export type ChoiceAnswer = z.infer<typeof ChoiceAnswerSchema>
export type DetailedAnswer = z.infer<typeof DetailedAnswerSchema>
export type SolutionStep = z.infer<typeof SolutionStepSchema>
export type Task = z.infer<typeof TaskSchema>
export type Method = z.infer<typeof MethodSchema>
export type SubjectPack = z.infer<typeof SubjectPackSchema>
