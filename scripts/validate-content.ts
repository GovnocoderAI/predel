import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const path = resolve(process.cwd(), 'src/content/index.json')
try {
  const raw = readFileSync(path, 'utf8')
  JSON.parse(raw)
  console.log('Контент проверен: базовая структура корректна')
} catch (error) {
  if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
    console.log('Контент ещё не добавлен: проверка пропущена')
    process.exit(0)
  }
  console.error('Ошибка проверки контента:', error)
  process.exit(1)
}
