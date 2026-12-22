import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { SubjectPackSchema, type SubjectPack } from '../src/content/schema.ts'
import { checkAnswer } from '../src/lib/answers.ts'
import { SUBJECTS, type SubjectId } from '../src/lib/subjects.ts'

const requireFull = process.argv.includes('--full') || process.env.PREDEL_REQUIRE_FULL === '1'
const packsDir = resolve(process.cwd(), 'src/content/packs')
const subjects: SubjectId[] = ['math', 'physics', 'informatics']
const errors: string[] = []
const globalTaskIds = new Set<string>()
const globalMethodIds = new Set<string>()
let totalTasks = 0
let totalMethods = 0

function fail(message: string) {
  errors.push(message)
}

for (const subject of subjects) {
  const file = resolve(packsDir, `${subject}.json`)
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    fail(`${subject}: не удалось прочитать JSON — ${(error as Error).message}`)
    continue
  }

  const parsed = SubjectPackSchema.safeParse(raw)
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      fail(`${subject}: ${issue.path.join('.') || 'корень'} — ${issue.message}`)
    }
    continue
  }

  const pack: SubjectPack = parsed.data
  const config = SUBJECTS[subject]
  const taskIds = new Set(pack.tasks.map((task) => task.id))
  const methodIds = new Set(pack.methods.map((method) => method.id))

  for (const task of pack.tasks) {
    if (globalTaskIds.has(task.id)) fail(`${subject}: задача ${task.id} повторяется между пакетами`)
    globalTaskIds.add(task.id)
    if (task.methodIds.length === 0) continue
    for (const methodId of task.methodIds) {
      if (!methodIds.has(methodId)) fail(`${task.id}: метод ${methodId} не найден`)
    }
  }

  for (const method of pack.methods) {
    if (globalMethodIds.has(method.id)) fail(`${subject}: метод ${method.id} повторяется между пакетами`)
    globalMethodIds.add(method.id)
    for (const taskId of method.relatedTaskIds) {
      if (!taskIds.has(taskId)) fail(`${method.id}: связанная задача ${taskId} не найдена`)
    }
  }

  const coveredNumbers = new Set(pack.tasks.map((task) => task.number))
  const methodNumbers = new Set(pack.methods.flatMap((method) => method.examNumbers))
  const missingTasks = config.numbers.filter((item) => !coveredNumbers.has(item.number))
  const missingMethods = config.numbers.filter((item) => !methodNumbers.has(item.number))

  if (requireFull) {
    if (missingTasks.length > 0) {
      fail(`${subject}: нет задач для номеров ${missingTasks.map((item) => item.number).join(', ')}`)
    }
    if (missingMethods.length > 0) {
      fail(`${subject}: нет методов для номеров ${missingMethods.map((item) => item.number).join(', ')}`)
    }
  }

  const countsByNumber = new Map<number, number>()
  for (const task of pack.tasks) countsByNumber.set(task.number, (countsByNumber.get(task.number) ?? 0) + 1)
  const duplicatedNumbers = [...countsByNumber.entries()].filter(([, count]) => count > 1)
  if (duplicatedNumbers.length > 0) {
    console.log(`${subject}: дополнительные задачи по номерам ${duplicatedNumbers.map(([number]) => number).join(', ')}`)
  }

  for (const task of pack.tasks) {
    const empty = checkAnswer(task.answer, '')
    if (task.answer.kind === 'detailed' && empty.status !== 'manual') {
      fail(`${task.id}: развёрнутый ответ должен возвращать статус manual`)
    }
    if (task.answer.kind !== 'detailed' && empty.status !== 'empty') {
      fail(`${task.id}: пустой ответ должен возвращать статус empty`)
    }
  }

  totalTasks += pack.tasks.length
  totalMethods += pack.methods.length
  console.log(
    `${config.name}: ${pack.tasks.length} задач, ${pack.methods.length} методов, номера ${coveredNumbers.size}/${config.taskCount}`,
  )
}

if (errors.length > 0) {
  console.error(`\nОшибки контента (${errors.length}):`)
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.log(`\nКонтент корректен: ${totalTasks} задач, ${totalMethods} методов`)
