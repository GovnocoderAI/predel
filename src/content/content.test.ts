import { describe, expect, it } from 'vitest'
import informaticsRaw from './packs/informatics.json'
import mathRaw from './packs/math.json'
import physicsRaw from './packs/physics.json'
import { checkAnswer, formatAnswer } from '../lib/answers'
import { SubjectPackSchema, TaskSchema, type SubjectPack, type Task } from './schema'

const packs: SubjectPack[] = [mathRaw, physicsRaw, informaticsRaw].map((raw) => SubjectPackSchema.parse(raw))
const tasks: Task[] = packs.flatMap((pack) => pack.tasks)

function wrongValueFor(answer: Extract<Task['answer'], { kind: 'numeric' }>): string {
  return String(answer.value + 1)
}

function wrongTextFor(answer: Extract<Task['answer'], { kind: 'text' }>): string {
  const accepted = new Set(answer.accepted.map((item) => item.toLowerCase()))
  let candidate = 'заведомо неверный ответ'
  while (accepted.has(candidate.toLowerCase())) candidate += '!'
  return candidate
}

function wrongSequenceFor(answer: Extract<Task['answer'], { kind: 'sequence' }>): string {
  const accepted = new Set(answer.accepted.map((item) => item.trim()))
  let candidate = '0 0 0 0'
  while (accepted.has(candidate)) candidate += ' 0'
  return candidate
}

describe('пакеты контента', () => {
  it('проходят схему и не содержат повторов', () => {
    expect(new Set(tasks.map((task) => task.id)).size).toBe(tasks.length)
    expect(packs.map((pack) => pack.subject)).toEqual(['math', 'physics', 'informatics'])
  })

  it('закрывает все номера и методы трёх предметов', () => {
    expect(tasks).toHaveLength(72)
    expect(packs.map((pack) => pack.tasks.length)).toEqual([19, 26, 27])
    expect(packs.flatMap((pack) => pack.methods)).toHaveLength(17)
    for (const pack of packs) {
      const config = pack.subject === 'math' ? 19 : pack.subject === 'physics' ? 26 : 27
      const taskNumbers = new Set(pack.tasks.map((task) => task.number))
      const methodNumbers = new Set(pack.methods.flatMap((method) => method.examNumbers))
      for (let number = 1; number <= config; number += 1) {
        expect(taskNumbers.has(number), `${pack.subject}: задача ${number}`).toBe(true)
        expect(methodNumbers.has(number), `${pack.subject}: метод ${number}`).toBe(true)
      }
      expect(pack.tasks.every((task) => task.methodIds.length > 0)).toBe(true)
      expect(pack.methods.every((method) => method.relatedTaskIds.length > 0)).toBe(true)
    }
  })

  it('у каждой задачи есть решение, источник и допустимая сложность', () => {
    for (const task of tasks) {
      expect(task.solution.length).toBeGreaterThan(0)
      expect(task.solution.every((step) => step.title.length > 2 && step.content.length > 1)).toBe(true)
      expect(task.source.label.length).toBeGreaterThan(2)
      expect([1, 2, 3]).toContain(task.difficulty)
      expect(task.year).toBe(2027)
    }
  })

  it('автопроверяемые ответы принимают верное значение и отклоняют неверное', () => {
    for (const task of tasks) {
      const answer = task.answer
      if (answer.kind === 'detailed') {
        expect(checkAnswer(answer, '').status).toBe('manual')
        expect(answer.criteria.reduce((sum, item) => sum + item.points, 0)).toBe(answer.maxScore)
        continue
      }
      if (answer.kind === 'numeric') {
        expect(checkAnswer(answer, String(answer.value)), task.id).toMatchObject({ status: 'correct' })
        expect(checkAnswer(answer, String(answer.value).replace('.', ',')), task.id).toMatchObject({ status: 'correct' })
        expect(checkAnswer(answer, wrongValueFor(answer)), task.id).toMatchObject({ status: 'incorrect' })
      }
      if (answer.kind === 'text') {
        for (const variant of answer.accepted) {
          expect(checkAnswer(answer, variant), task.id).toMatchObject({ status: 'correct' })
        }
        expect(checkAnswer(answer, wrongTextFor(answer)), task.id).toMatchObject({ status: 'incorrect' })
      }
      if (answer.kind === 'sequence') {
        for (const variant of answer.accepted) {
          expect(checkAnswer(answer, variant), task.id).toMatchObject({ status: 'correct' })
          expect(checkAnswer(answer, variant.replace(/ /g, ',')), task.id).toMatchObject({ status: 'correct' })
        }
        expect(checkAnswer(answer, wrongSequenceFor(answer)), task.id).toMatchObject({ status: 'incorrect' })
      }
      if (answer.kind === 'choice') {
        expect(checkAnswer(answer, answer.correct), task.id).toMatchObject({ status: 'correct' })
        const wrong = answer.options.find((option) => !answer.correct.includes(option.value))
        if (wrong) expect(checkAnswer(answer, [wrong.value]), task.id).toMatchObject({ status: 'incorrect' })
      }
      expect(checkAnswer(answer, ''), task.id).toMatchObject({ status: 'empty' })
      expect(formatAnswer(answer), task.id).not.toBeNull()
    }
  })

  it('отклоняет некорректные задачи', () => {
    const valid = tasks[0]!
    expect(() => TaskSchema.parse({ ...valid, statement: 'коротко' })).toThrow()
    expect(() => TaskSchema.parse({ ...valid, answer: { kind: 'detailed', maxScore: 2, criteria: [{ id: 'a', label: 'Один', points: 1 }], reference: '1' } })).toThrow()
    expect(() =>
      TaskSchema.parse({
        ...valid,
        answer: {
          kind: 'choice',
          options: [
            { value: 'a', label: 'А' },
            { value: 'b', label: 'Б' },
          ],
          correct: ['c'],
        },
      }),
    ).toThrow()
    expect(() => TaskSchema.parse({ ...valid, id: 'bad-id' })).toThrow()
  })
})
