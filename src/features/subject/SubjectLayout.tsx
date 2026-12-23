import { useEffect, type CSSProperties } from 'react'
import { BookOpen, LayoutGrid, Library, Timer } from 'lucide-react'
import { Link, Outlet, useLocation, useParams } from 'react-router-dom'
import { NotFoundPage } from '../../app/NotFoundPage'
import { subjectIcons } from '../../components/subjectIcons'
import { formatDuration, isSubjectId, SUBJECT_LIST, SUBJECTS, type SubjectId } from '../../lib/subjects'
import { useSettings } from '../../stores/settings'
import './subject.css'

const subnav = [
  { key: '', label: 'Обзор', icon: LayoutGrid, match: (path: string, base: string) => path === base },
  {
    key: 'tasks',
    label: 'Банк задач',
    icon: Library,
    match: (path: string, base: string) => path.startsWith(`${base}/tasks`) || path.startsWith(`${base}/task/`),
  },
  { key: 'trainer', label: 'Тренажёр', icon: Timer, match: (path: string, base: string) => path.startsWith(`${base}/trainer`) || path.startsWith(`${base}/attempt/`) },
  {
    key: 'builder',
    label: 'Конструктор',
    icon: LayoutGrid,
    match: (path: string, base: string) => path.startsWith(`${base}/builder`) || path.startsWith(`${base}/variants`),
  },
  { key: 'methods', label: 'Методы', icon: BookOpen, match: (path: string, base: string) => path.startsWith(`${base}/methods`) },
] as const

function sectionTarget(pathname: string, subject: string): string {
  const segments = pathname.split('/').filter(Boolean)
  if (segments[0] !== subject) return ''
  const tail = segments.slice(1).join('/')
  if (tail.startsWith('tasks') || tail.startsWith('task/')) return 'tasks'
  if (tail.startsWith('trainer') || tail.startsWith('attempt/')) return 'trainer'
  if (tail.startsWith('builder') || tail.startsWith('variants')) return 'builder'
  if (tail.startsWith('methods')) return 'methods'
  return ''
}

export function SubjectLayout() {
  const { subject } = useParams()
  const location = useLocation()
  const lastSubject = useSettings((state) => state.lastSubject)
  const setLastSubject = useSettings((state) => state.setLastSubject)

  useEffect(() => {
    if (isSubjectId(subject) && subject !== lastSubject) setLastSubject(subject)
  }, [subject, lastSubject, setLastSubject])

  if (!isSubjectId(subject)) return <NotFoundPage />

  const config = SUBJECTS[subject]
  const Icon = subjectIcons[subject]
  const base = `/${subject}`
  const target = sectionTarget(location.pathname, subject)

  return (
    <div
      className="subject-shell"
      style={{ '--subject-color': config.color, '--subject-gradient': config.gradient } as CSSProperties}
    >
      <div className="subject-top">
        <div className="container">
          <div className="subject-top__row">
            <div className="subject-top__identity">
              <span className="subject-top__icon">
                <Icon size={26} strokeWidth={1.9} />
              </span>
              <div>
                <div className="subject-top__title">
                  <h1>{config.name}</h1>
                  <span className="badge">{config.profile}</span>
                </div>
                <div className="subject-top__stats">
                  <span>{config.taskCount} заданий</span>
                  <span>{config.maxPrimary} первичных баллов</span>
                  <span>{formatDuration(config.durationMinutes)}</span>
                </div>
              </div>
            </div>
            <nav className="subject-switch" aria-label="Выбор предмета">
              {SUBJECT_LIST.map((item) => (
                <Link
                  key={item.id}
                  to={`/${item.id}${target ? `/${target}` : ''}`}
                  className={`subject-switch__item${item.id === subject ? ' is-active' : ''}`}
                  aria-current={item.id === subject ? 'true' : undefined}
                >
                  <span style={{ background: item.color }} />
                  {item.shortName}
                </Link>
              ))}
            </nav>
          </div>
          <nav className="subject-nav" aria-label={`Разделы предмета ${config.name}`}>
            {subnav.map((item) => {
              const href = item.key ? `${base}/${item.key}` : base
              const active = item.match(location.pathname, base)
              return (
                <Link
                  key={item.key || 'overview'}
                  to={href}
                  className={`subject-nav__item${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  <item.icon size={16} strokeWidth={1.9} />
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>
      </div>
      <Outlet context={{ subject: subject as SubjectId }} />
    </div>
  )
}
