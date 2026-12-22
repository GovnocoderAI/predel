import { useEffect } from 'react'
import {
  BarChart3,
  BookOpen,
  Code2,
  Home,
  LayoutGrid,
  Library,
  PenTool,
  Settings,
  Timer,
} from 'lucide-react'
import { HashRouter, Link, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Logo } from './components/Logo'
import { ScrollToTop } from './components/ScrollToTop'
import { ThemeToggle } from './components/ThemeToggle'
import { HomePage } from './features/home/HomePage'
import { PlaceholderPage } from './features/placeholder/PlaceholderPage'
import { isSubjectId, SUBJECTS, SUBJECT_LIST, type SubjectId } from './lib/subjects'
import { applyTheme, useSettings } from './stores/settings'
import { NotFoundPage } from './app/NotFoundPage'
import './app/app.css'

const navItems = [
  { key: 'home', label: 'Главная', icon: Home },
  { key: 'tasks', label: 'Банк задач', icon: Library },
  { key: 'trainer', label: 'Тренажёр', icon: Timer },
  { key: 'builder', label: 'Конструктор', icon: LayoutGrid },
  { key: 'boards', label: 'Доски', icon: PenTool },
  { key: 'methods', label: 'Методы', icon: BookOpen },
] as const

const mobileItems = [
  { key: 'home', label: 'Главная', icon: Home },
  { key: 'tasks', label: 'Банк', icon: Library },
  { key: 'trainer', label: 'Тренажёр', icon: Timer },
  { key: 'boards', label: 'Доски', icon: PenTool },
  { key: 'progress', label: 'Прогресс', icon: BarChart3 },
] as const

function getSubjectFromPath(pathname: string): SubjectId | null {
  const first = pathname.split('/').filter(Boolean)[0]
  return isSubjectId(first) ? first : null
}

function isNavActive(key: (typeof navItems)[number]['key'], pathname: string): boolean {
  if (key === 'home') return pathname === '/'
  if (key === 'boards') return pathname === '/boards' || pathname.startsWith('/boards/') || pathname === '/sections'
  if (key === 'tasks') return pathname.includes('/tasks') || pathname.includes('/task/')
  if (key === 'trainer') return pathname.endsWith('/trainer') || pathname.includes('/attempt/')
  if (key === 'builder') return pathname.endsWith('/builder') || pathname.includes('/variants')
  if (key === 'methods') return pathname.includes('/methods')
  return false
}

function navHref(key: (typeof navItems)[number]['key'], subject: SubjectId): string {
  if (key === 'home') return '/'
  if (key === 'boards') return '/boards'
  return `/${subject}/${key}`
}

function Header() {
  const location = useLocation()
  const lastSubject = useSettings((state) => state.lastSubject)
  const setLastSubject = useSettings((state) => state.setLastSubject)
  const pathSubject = getSubjectFromPath(location.pathname)
  const subject = pathSubject ?? lastSubject

  useEffect(() => {
    if (pathSubject && pathSubject !== lastSubject) setLastSubject(pathSubject)
  }, [pathSubject, lastSubject, setLastSubject])

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Logo />
        <nav className="site-nav" aria-label="Основная навигация">
          {navItems.map(({ key, label, icon: Icon }) => {
            const active = isNavActive(key, location.pathname)
            return (
              <Link
                key={key}
                to={navHref(key, subject)}
                className={`site-nav__link${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={16} strokeWidth={1.9} />
                {label}
              </Link>
            )
          })}
        </nav>
        <div className="site-header__actions">
          <Link to="/progress" className="icon-btn hide-mobile" aria-label="Прогресс" title="Прогресс">
            <BarChart3 size={18} strokeWidth={1.9} />
          </Link>
          <ThemeToggle />
          <Link to="/settings" className="icon-btn hide-mobile" aria-label="Настройки" title="Настройки">
            <Settings size={18} strokeWidth={1.9} />
          </Link>
        </div>
      </div>
    </header>
  )
}

function MobileNav() {
  const location = useLocation()
  const lastSubject = useSettings((state) => state.lastSubject)
  const pathSubject = getSubjectFromPath(location.pathname)
  const subject = pathSubject ?? lastSubject

  return (
    <nav className="mobile-nav" aria-label="Мобильная навигация">
      {mobileItems.map(({ key, label, icon: Icon }) => {
        const to =
          key === 'home' ? '/' : key === 'boards' ? '/boards' : key === 'progress' ? '/progress' : `/${subject}/${key}`
        const active =
          key === 'progress' ? location.pathname === '/progress' : isNavActive(key, location.pathname)
        return (
          <Link key={key} to={to} className={`mobile-nav__link${active ? ' is-active' : ''}`}>
            <Icon size={19} strokeWidth={1.9} />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

function Footer() {
  const lastSubject = useSettings((state) => state.lastSubject)
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <Logo />
            <p>
              Банк задач, конструктор вариантов, тренажёр экзамена и доски для решений. Подготовка к ЕГЭ по
              профильной математике, физике и информатике.
            </p>
          </div>
          <div>
            <h4>Предметы</h4>
            <div className="site-footer__links">
              {SUBJECT_LIST.map((subject) => (
                <Link key={subject.id} to={`/${subject.id}`}>
                  {subject.name}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h4>Разделы</h4>
            <div className="site-footer__links">
              <Link to={`/${lastSubject}/tasks`}>Банк задач</Link>
              <Link to={`/${lastSubject}/trainer`}>Тренажёр экзамена</Link>
              <Link to={`/${lastSubject}/builder`}>Конструктор вариантов</Link>
              <Link to="/boards">Доски</Link>
              <Link to="/progress">Прогресс</Link>
              <Link to="/settings">Настройки</Link>
            </div>
          </div>
        </div>
        <div className="site-footer__bottom">
          <span>© 2026 Предел. Задания ориентированы на демоверсии ФИПИ 2027.</span>
          <a href="https://github.com/GovnocoderAI/predel" target="_blank" rel="noreferrer">
            <Code2 size={15} />
            Исходный код
          </a>
        </div>
      </div>
    </footer>
  )
}

type SubjectView =
  | 'overview'
  | 'tasks'
  | 'task'
  | 'trainer'
  | 'builder'
  | 'variants'
  | 'attempt'
  | 'methods'
  | 'method'

function SubjectPlaceholder({ view }: { view: SubjectView }) {
  const { subject } = useParams()
  if (!isSubjectId(subject)) return <NotFoundPage />
  const config = SUBJECTS[subject]
  const copy: Record<SubjectView, [string, string, string]> = {
    overview: [
      `${config.name} · ЕГЭ 2027`,
      `${config.name}: обзор предмета`,
      `${config.taskCount} заданий, ${config.maxPrimary} первичных баллов и ${config.durationMinutes} минут. Дашборд предмета появится на следующем шаге.`,
    ],
    tasks: [
      `${config.name} · Банк задач`,
      'Банк задач',
      'Фильтры по номерам, темам и сложности, поиск, автопроверка и решения. Раздел наполняется на следующем шаге.',
    ],
    task: [`${config.name} · Задача`, 'Страница задачи', 'Условие, ответ, решение и доска будут собраны на следующем шаге.'],
    trainer: [
      `${config.name} · Тренажёр`,
      'Тренажёр экзамена',
      'Таймер, бланк ответов, навигация и разбор результата. Раздел появится после сборки банка задач.',
    ],
    builder: [
      `${config.name} · Конструктор`,
      'Конструктор вариантов',
      'Собери вариант по структуре экзамена или из выбранных номеров. Раздел появится после сборки банка задач.',
    ],
    variants: [`${config.name} · Варианты`, 'Мои варианты', 'Сохранённые варианты и ссылки на них появятся вместе с конструктором.'],
    attempt: [`${config.name} · Результат`, 'Результат попытки', 'Разбор попытки появится вместе с тренажёром.'],
    methods: [
      `${config.name} · Методы`,
      'Методы решения',
      'Алгоритмы, примеры и типичные ошибки по каждому номеру. Раздел наполняется вместе с банком задач.',
    ],
    method: [`${config.name} · Метод`, 'Статья метода', 'Подробный разбор типа задания появится вместе с методическим разделом.'],
  }
  const [eyebrow, title, description] = copy[view]
  return (
    <PlaceholderPage
      eyebrow={eyebrow}
      title={title}
      description={description}
      backTo={`/${subject}`}
      backLabel={`К предмету «${config.name}»`}
    />
  )
}

function SubjectIndex() {
  const { subject } = useParams()
  if (!isSubjectId(subject)) return <NotFoundPage />
  const config = SUBJECTS[subject]
  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <span className="eyebrow">{config.name} · ЕГЭ 2027</span>
          <h1>{config.name}</h1>
          <p>{config.description}</p>
        </div>
      </div>
      <div className="card" style={{ padding: 24 }}>
        <h2 style={{ fontSize: 22 }}>Раздел готовится</h2>
        <p className="muted" style={{ marginTop: 8 }}>
          Банк задач, тренажёр, конструктор и методы появятся в следующих ветках. Структура предмета уже
          зафиксирована: {config.taskCount} заданий, {config.maxPrimary} первичных баллов, {config.durationMinutes} минут.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
          <Link to={`/${subject}/tasks`} className="btn btn--primary">
            Банк задач
          </Link>
          <Link to="/" className="btn">
            Все предметы
          </Link>
        </div>
      </div>
    </div>
  )
}

function AppFrame() {
  const theme = useSettings((state) => state.theme)

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/:subject" element={<SubjectIndex />} />
          <Route path="/:subject/tasks" element={<SubjectPlaceholder view="tasks" />} />
          <Route path="/:subject/task/:taskId" element={<SubjectPlaceholder view="task" />} />
          <Route path="/:subject/trainer" element={<SubjectPlaceholder view="trainer" />} />
          <Route path="/:subject/builder" element={<SubjectPlaceholder view="builder" />} />
          <Route path="/:subject/variants" element={<SubjectPlaceholder view="variants" />} />
          <Route path="/:subject/attempt/:attemptId" element={<SubjectPlaceholder view="attempt" />} />
          <Route path="/:subject/methods" element={<SubjectPlaceholder view="methods" />} />
          <Route path="/:subject/methods/:methodId" element={<SubjectPlaceholder view="method" />} />
          <Route
            path="/boards"
            element={
              <PlaceholderPage
                eyebrow="Инструменты"
                title="Доски"
                description="Личные доски и доски, привязанные к задачам. Карандаш, ластик, линейка, фигуры, формулы и экспорт появятся в отдельной ветке."
              />
            }
          />
          <Route
            path="/boards/:boardId"
            element={
              <PlaceholderPage
                eyebrow="Инструменты"
                title="Рабочая доска"
                description="Редактор доски появится в ветке инструментов."
              />
            }
          />
          <Route
            path="/sections"
            element={
              <PlaceholderPage
                eyebrow="Инструменты"
                title="Конструктор сечений"
                description="3D-движок сечений из sechenie-engine будет перенесён вместе с пресетами задач."
              />
            }
          />
          <Route
            path="/progress"
            element={
              <PlaceholderPage
                eyebrow="Статистика"
                title="Прогресс"
                description="Решённые задачи, точность по номерам и история попыток появятся после сборки банка и тренажёра."
              />
            }
          />
          <Route
            path="/settings"
            element={
              <PlaceholderPage
                eyebrow="Настройки"
                title="Настройки"
                description="Темы, экспорт данных и сброс прогресса появятся в финальных ветках."
              />
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
      <MobileNav />
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <ScrollToTop />
        <AppFrame />
      </HashRouter>
    </ErrorBoundary>
  )
}
