import { describe, expect, it } from 'vitest'
import { SUBJECTS, formatDuration, getExamNumber, isSubjectId, totalsAreValid } from './subjects'

describe('структура предметов ЕГЭ 2027', () => {
  it('содержит три предмета', () => {
    expect(Object.keys(SUBJECTS)).toEqual(['math', 'physics', 'informatics'])
  })

  it('распознаёт только известные предметы', () => {
    expect(isSubjectId('math')).toBe(true)
    expect(isSubjectId('physics')).toBe(true)
    expect(isSubjectId('informatics')).toBe(true)
    expect(isSubjectId('russian')).toBe(false)
    expect(isSubjectId(undefined)).toBe(false)
  })

  it.each([
    ['math', 19, 32],
    ['physics', 26, 45],
    ['informatics', 27, 29],
  ] as const)('%s: количество заданий и первичный балл', (subject, count, primary) => {
    expect(SUBJECTS[subject].taskCount).toBe(count)
    expect(SUBJECTS[subject].maxPrimary).toBe(primary)
    expect(SUBJECTS[subject].numbers).toHaveLength(count)
    expect(totalsAreValid(subject)).toBe(true)
  })

  it('нумерует задания без пропусков', () => {
    for (const subject of Object.values(SUBJECTS)) {
      expect(subject.numbers.map((item) => item.number)).toEqual(
        Array.from({ length: subject.taskCount }, (_, index) => index + 1),
      )
    }
  })

  it('у каждого задания есть положительный вес и корректная часть', () => {
    for (const subject of Object.values(SUBJECTS)) {
      for (const item of subject.numbers) {
        expect(item.maxScore).toBeGreaterThan(0)
        expect(item.part).toBeGreaterThanOrEqual(1)
        expect(item.part).toBeLessThanOrEqual(2)
        expect(item.title.length).toBeGreaterThan(2)
        expect(item.shortTitle.length).toBeGreaterThan(1)
      }
    }
  })

  it('все экзамены длятся 235 минут', () => {
    for (const subject of Object.values(SUBJECTS)) {
      expect(subject.durationMinutes).toBe(235)
    }
    expect(formatDuration(235)).toBe('3 ч 55 мин')
    expect(formatDuration(180)).toBe('3 ч')
  })

  it('части и формат ответа совпадают со спецификацией', () => {
    const mathPart1 = SUBJECTS.math.numbers.filter((item) => item.part === 1)
    const mathPart2 = SUBJECTS.math.numbers.filter((item) => item.part === 2)
    expect(mathPart1).toHaveLength(12)
    expect(mathPart2).toHaveLength(7)
    expect(mathPart1.every((item) => item.answerMode === 'auto')).toBe(true)
    expect(mathPart2.every((item) => item.answerMode === 'detailed')).toBe(true)

    const physicsPart1 = SUBJECTS.physics.numbers.filter((item) => item.part === 1)
    expect(physicsPart1).toHaveLength(20)
    expect(SUBJECTS.physics.numbers.filter((item) => item.part === 2)).toHaveLength(6)
    expect(physicsPart1.every((item) => item.answerMode === 'auto')).toBe(true)
    expect(SUBJECTS.physics.numbers.filter((item) => item.part === 2).every((item) => item.answerMode === 'detailed')).toBe(true)

    expect(SUBJECTS.informatics.numbers.every((item) => item.answerMode === 'auto')).toBe(true)
    expect(getExamNumber('informatics', 26)?.maxScore).toBe(2)
    expect(getExamNumber('informatics', 27)?.maxScore).toBe(2)
  })
})
