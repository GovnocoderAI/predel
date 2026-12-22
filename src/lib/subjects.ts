export type SubjectId = 'math' | 'physics' | 'informatics'
export type PartNumber = 1 | 2
export type AnswerMode = 'auto' | 'detailed'

export type ExamNumber = {
  number: number
  title: string
  shortTitle: string
  part: PartNumber
  maxScore: number
  answerMode: AnswerMode
}

export type SubjectConfig = {
  id: SubjectId
  name: string
  shortName: string
  profile: string
  tagline: string
  description: string
  color: string
  colorSoft: string
  gradient: string
  examYear: number
  taskCount: number
  durationMinutes: number
  maxPrimary: number
  numbers: ExamNumber[]
}

const mathTitles: Record<number, [string, string]> = {
  1: ['Планиметрия', 'Планиметрия'],
  2: ['Векторы', 'Векторы'],
  3: ['Стереометрия', 'Стереометрия'],
  4: ['Начала теории вероятностей', 'Вероятность'],
  5: ['Вероятности сложных событий', 'Сложная вероятность'],
  6: ['Простейшие уравнения', 'Уравнения'],
  7: ['Вычисления и преобразования', 'Вычисления'],
  8: ['Производная и первообразная', 'Производная'],
  9: ['Задачи с прикладным содержанием', 'Прикладные задачи'],
  10: ['Текстовые задачи', 'Текстовые задачи'],
  11: ['Графики функций', 'Графики'],
  12: ['Исследование функций', 'Исследование функций'],
  13: ['Уравнения', 'Уравнения'],
  14: ['Стереометрическая задача', 'Стереометрия'],
  15: ['Неравенства', 'Неравенства'],
  16: ['Финансовая грамотность', 'Финансы'],
  17: ['Планиметрическая задача', 'Планиметрия'],
  18: ['Задача с параметром', 'Параметр'],
  19: ['Числа и их свойства', 'Числа'],
}

const mathScores = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 3, 2, 2, 3, 4, 4]

const physicsTitles: Record<number, [string, string]> = {
  1: ['Кинематика', 'Кинематика'],
  2: ['Динамика', 'Динамика'],
  3: ['Законы сохранения в механике', 'Законы сохранения'],
  4: ['Статика. Механические колебания и волны', 'Статика и колебания'],
  5: ['Механика: анализ утверждений', 'Механика: утверждения'],
  6: ['Механика: соответствие и изменение величин', 'Механика: соответствие'],
  7: ['Молекулярная физика', 'Молекулярная физика'],
  8: ['Термодинамика', 'Термодинамика'],
  9: ['Молекулярная физика и термодинамика: анализ утверждений', 'МКТ: утверждения'],
  10: ['Молекулярная физика и термодинамика: соответствие', 'МКТ: соответствие'],
  11: ['Электростатика. Постоянный ток', 'Электростатика'],
  12: ['Магнитное поле. Электромагнитная индукция', 'Магнетизм'],
  13: ['Электромагнитные колебания и волны. Оптика', 'Колебания и оптика'],
  14: ['Электродинамика: анализ утверждений', 'Электродинамика: утверждения'],
  15: ['Электродинамика: соответствие и изменение величин', 'Электродинамика: соответствие'],
  16: ['Физика атома и атомного ядра', 'Атом и ядро'],
  17: ['Квантовая физика: анализ и соответствие', 'Квантовая физика'],
  18: ['Физические явления и закономерности', 'Явления и закономерности'],
  19: ['Измерения и погрешности', 'Измерения'],
  20: ['Планирование эксперимента', 'Эксперимент'],
  21: ['Качественные задачи по электродинамике', 'Качественная электродинамика'],
  22: ['Расчётные задачи по механике', 'Механика: расчёт'],
  23: ['Расчётные задачи по молекулярной физике и электродинамике', 'МКТ и электродинамика'],
  24: ['Сложные задачи по молекулярной физике и термодинамике', 'Сложная МКТ'],
  25: ['Сложные задачи по электродинамике', 'Сложная электродинамика'],
  26: ['Сложные задачи по механике с обоснованием модели', 'Механика: обоснование'],
}

const physicsScores = [1, 1, 1, 1, 2, 2, 1, 1, 2, 2, 1, 1, 1, 2, 2, 1, 2, 2, 1, 1, 3, 2, 2, 3, 3, 4]

const informaticsTitles: Record<number, [string, string]> = {
  1: ['Анализ информационных моделей', 'Информационные модели'],
  2: ['Построение таблиц истинности логических выражений', 'Таблицы истинности'],
  3: ['Поиск информации в реляционных базах данных', 'Базы данных'],
  4: ['Кодирование и декодирование информации', 'Кодирование'],
  5: ['Анализ и построение алгоритмов для исполнителей', 'Алгоритмы исполнителей'],
  6: ['Определение результатов работы простейших алгоритмов', 'Простейшие алгоритмы'],
  7: ['Кодирование и декодирование информации. Передача информации', 'Передача информации'],
  8: ['Перебор слов и системы счисления', 'Перебор слов'],
  9: ['Работа с таблицами', 'Работа с таблицами'],
  10: ['Поиск символов в текстовом редакторе', 'Поиск символов'],
  11: ['Вычисление количества информации', 'Количество информации'],
  12: ['Выполнение алгоритмов для исполнителей', 'Выполнение алгоритмов'],
  13: ['Организация компьютерных сетей. Адресация', 'Сети и адресация'],
  14: ['Кодирование чисел. Системы счисления', 'Системы счисления'],
  15: ['Преобразование логических выражений', 'Логические выражения'],
  16: ['Рекурсивные алгоритмы', 'Рекурсия'],
  17: ['Обработка числовой последовательности', 'Числовые последовательности'],
  18: ['Робот-сборщик монет', 'Робот-сборщик монет'],
  19: ['Выигрышная стратегия', 'Выигрышная стратегия'],
  20: ['Выигрышная стратегия', 'Выигрышная стратегия'],
  21: ['Выигрышная стратегия', 'Выигрышная стратегия'],
  22: ['Многопроцессорные системы', 'Многопроцессорные системы'],
  23: ['Оператор присваивания и ветвления. Перебор вариантов', 'Перебор вариантов'],
  24: ['Обработка символьных строк', 'Символьные строки'],
  25: ['Обработка целочисленной информации', 'Целочисленная информация'],
  26: ['Сортировка целочисленной информации', 'Сортировка'],
  27: ['Программирование', 'Программирование'],
}

const informaticsScores = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2]

function makeNumbers(
  titles: Record<number, [string, string]>,
  scores: number[],
  partBreak: number,
  answerMode: (number: number) => AnswerMode,
): ExamNumber[] {
  return Object.entries(titles).map(([key, [title, shortTitle]]) => {
    const number = Number(key)
    return {
      number,
      title,
      shortTitle,
      part: number <= partBreak ? 1 : 2,
      maxScore: scores[number - 1] ?? 1,
      answerMode: answerMode(number),
    }
  })
}

const mathAuto = (n: number): AnswerMode => (n <= 12 ? 'auto' : 'detailed')
const physicsAuto = (n: number): AnswerMode => (n <= 20 ? 'auto' : 'detailed')
const informaticsAuto = (): AnswerMode => 'auto'

export const SUBJECTS: Record<SubjectId, SubjectConfig> = {
  math: {
    id: 'math',
    name: 'Математика',
    shortName: 'Математика',
    profile: 'Профильный уровень',
    tagline: 'Точные методы для всех 19 номеров',
    description:
      'Планиметрия, стереометрия, производные, вероятности, параметры и экономические задачи. Каждый номер с разбором и возможностью собрать собственный вариант.',
    color: '#6c5ce7',
    colorSoft: '#ece9ff',
    gradient: 'linear-gradient(135deg, #6c5ce7 0%, #9b8df8 55%, #39d0a7 130%)',
    examYear: 2027,
    taskCount: 19,
    durationMinutes: 235,
    maxPrimary: 32,
    numbers: makeNumbers(mathTitles, mathScores, 12, mathAuto),
  },
  physics: {
    id: 'physics',
    name: 'Физика',
    shortName: 'Физика',
    profile: 'ЕГЭ',
    tagline: 'От кинематики до квантовой физики',
    description:
      'Механика, молекулярная физика, электродинамика, оптика, атом и ядро. Расчётные, качественные задачи и задания на методологию эксперимента.',
    color: '#c8451f',
    colorSoft: '#fde9e2',
    gradient: 'linear-gradient(135deg, #e4572e 0%, #f08a5d 55%, #6c5ce7 135%)',
    examYear: 2027,
    taskCount: 26,
    durationMinutes: 235,
    maxPrimary: 45,
    numbers: makeNumbers(physicsTitles, physicsScores, 20, physicsAuto),
  },
  informatics: {
    id: 'informatics',
    name: 'Информатика',
    shortName: 'Информатика',
    profile: 'ЕГЭ',
    tagline: 'Логика, алгоритмы и программирование',
    description:
      'Графы, таблицы истинности, базы данных, кодирование, системы счисления, исполнители, стратегии и задачи на программирование.',
    color: '#0d7259',
    colorSoft: '#dcf7ef',
    gradient: 'linear-gradient(135deg, #1fa987 0%, #39d0a7 55%, #6c5ce7 135%)',
    examYear: 2027,
    taskCount: 27,
    durationMinutes: 235,
    maxPrimary: 29,
    numbers: makeNumbers(informaticsTitles, informaticsScores, 25, informaticsAuto),
  },
}

export const SUBJECT_LIST: SubjectConfig[] = [SUBJECTS.math, SUBJECTS.physics, SUBJECTS.informatics]

export function isSubjectId(value: string | undefined): value is SubjectId {
  return value === 'math' || value === 'physics' || value === 'informatics'
}

export function getSubject(id: SubjectId): SubjectConfig {
  return SUBJECTS[id]
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours} ч ${rest} мин` : `${hours} ч`
}

export function getExamNumber(subject: SubjectId, number: number): ExamNumber | undefined {
  return SUBJECTS[subject].numbers.find((item) => item.number === number)
}

export function totalsAreValid(subject: SubjectId): boolean {
  const config = SUBJECTS[subject]
  const sum = config.numbers.reduce((acc, item) => acc + item.maxScore, 0)
  return sum === config.maxPrimary && config.numbers.length === config.taskCount
}
