import { useMemo } from 'react'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Library,
  PenTool,
  Play,
  RefreshCw,
  Target,
  Timer,
} from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import { subjectIcons } from '../../components/subjectIcons'
import { useSubjectPack } from '../../lib/useSubjectPack'
import { formatDuration, getSubject, type SubjectId } from '../../lib/subjects'
import { useProgress } from '../../stores/progress'
import './dashboard.css'

type OutletContext = { subject: SubjectId }

function ProgressRing({ percent }: { percent: number }) {
  const value = Math.max(0, Math.min(100, Math.round(percent)))
  return (
    <div
      className="progress-ring"
      style={{ background: `conic-gradient(var(--acc-2) ${value * 3.6}deg, var(--ln) 0deg)` }}
      role="img"
      aria-label={`Решено ${value}%`}
    >
      <div className="progress-ring__inner">
        <strong>{value}%</strong>
        <span>пройдено</span>
      </div>
    </div>
  )
}

export function SubjectDashboard() {
  const { subject } = useOutletContext<OutletContext>()
  const config = getSubject(subject)
  const Icon = subjectIcons[subject]
  const { pack, loading, error } = useSubjectPack(subject)
  const progress = useProgress((state) => state.tasks)
  const cart = useProgress((state) => state.cart[subject])
  const tasks = pack?.tasks ?? []

  const stats = useMemo(() => {
    const byNumber = new Map<number, { total: number; solved: number }>()
    let solved = 0
    let attempted = 0
    for (const task of tasks) {
      const entry = byNumber.get(task.number) ?? { total: 0, solved: 0 }
      entry.total += 1
      const state = progress[task.id]
      if (state?.solved) {
        entry.solved += 1
        solved += 1
      }
      if (state) attempted += 1
      byNumber.set(task.number, entry)
    }
    return {
      byNumber,
      solved,
      attempted,
      total: tasks.length,
      percent: tasks.length ? (solved / tasks.length) * 100 : 0,
      nextTask: tasks.find((task) => !progress[task.id]?.solved) ?? tasks[0] ?? null,
    }
  }, [tasks, progress])

  if (loading) {
    return (
      <div className="container page">
        <div className="dash-skeleton" aria-label="Загрузка предмета">
          <div className="card dash-skeleton__hero" />
          <div className="dash-skeleton__grid">
            <div className="card" />
            <div className="card" />
            <div className="card" />
          </div>
          <div className="card dash-skeleton__list" />
        </div>
      </div>
    )
  }

  if (error || !pack) {
    return (
      <div className="container page">
        <div className="card dash-error">
          <span className="dash-error__icon">
            <RefreshCw size={22} />
          </span>
          <h2>Не удалось загрузить задачи</h2>
          <p>{error ?? 'Пакет контента не найден.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            <RefreshCw size={16} />
            Повторить
          </button>
        </div>
      </div>
    )
  }

  const parts = [1, 2] as const

  return (
    <div className="container page dash">
      <section className="dash-hero card">
        <div className="dash-hero__copy">
          <span className="eyebrow">
            <Icon size={14} />
            {config.name} · ЕГЭ {config.examYear}
          </span>
          <h2>{config.tagline}</h2>
          <p>{config.description}</p>
          <div className="dash-hero__actions">
            {stats.nextTask ? (
              <Link to={`/${subject}/task/${stats.nextTask.id}`} className="btn btn--primary btn--lg">
                <Play size={17} />
                {stats.attempted > 0 ? 'Продолжить подготовку' : 'Начать с первой задачи'}
              </Link>
            ) : null}
            <Link to={`/${subject}/tasks`} className="btn btn--lg">
              <Library size={17} />
              Весь банк задач
            </Link>
          </div>
        </div>
        <div className="dash-hero__progress">
          <ProgressRing percent={stats.percent} />
          <div className="dash-hero__progress-copy">
            <strong>
              {stats.solved} из {stats.total} задач
            </strong>
            <span>решено в банке предмета</span>
            <div className="dash-hero__mini">
              <span>
                <Target size={14} /> Попыток: {stats.attempted}
              </span>
              <span>
                <Clock size={14} /> {formatDuration(config.durationMinutes)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="dash-quick" aria-label="Быстрые действия">
        <Link to={`/${subject}/trainer`} className="quick-card card">
          <span className="quick-card__icon quick-card__icon--purple">
            <Timer size={21} />
          </span>
          <div>
            <strong>Тренажёр экзамена</strong>
            <small>Полный вариант с таймером и бланком ответов</small>
          </div>
          <ArrowRight size={17} />
        </Link>
        <Link to={`/${subject}/builder`} className="quick-card card">
          <span className="quick-card__icon quick-card__icon--teal">
            <LayoutGrid size={21} />
          </span>
          <div>
            <strong>Конструктор вариантов</strong>
            <small>{cart.length > 0 ? `В корзине ${cart.length} задач` : 'Собери свой набор заданий'}</small>
          </div>
          <ArrowRight size={17} />
        </Link>
        <Link to={`/${subject}/methods`} className="quick-card card">
          <span className="quick-card__icon quick-card__icon--orange">
            <BookOpen size={21} />
          </span>
          <div>
            <strong>Методы решения</strong>
            <small>Алгоритмы, примеры и типичные ошибки</small>
          </div>
          <ArrowRight size={17} />
        </Link>
        <Link to="/boards" className="quick-card card">
          <span className="quick-card__icon quick-card__icon--purple">
            <PenTool size={21} />
          </span>
          <div>
            <strong>Доски</strong>
            <small>Чертежи и решения в одном месте</small>
          </div>
          <ArrowRight size={17} />
        </Link>
      </section>

      <section className="dash-numbers">
        <div className="dash-section-head">
          <div>
            <span className="eyebrow">Структура экзамена</span>
            <h2>Задания по номерам</h2>
          </div>
          <p>Выбери номер, чтобы открыть задачи темы. Прогресс считается по решённым задачам банка.</p>
        </div>
        {parts.map((part) => {
          const numbers = config.numbers.filter((item) => item.part === part)
          return (
            <div className="dash-part" key={part}>
              <div className="dash-part__head">
                <h3>
                  Часть {part}
                  <span>
                    задания {numbers[0]?.number}–{numbers[numbers.length - 1]?.number}
                  </span>
                </h3>
                <span className="badge">{numbers.length} номеров</span>
              </div>
              <div className="number-grid">
                {numbers.map((item) => {
                  const entry = stats.byNumber.get(item.number)
                  const total = entry?.total ?? 0
                  const solved = entry?.solved ?? 0
                  const percent = total ? (solved / total) * 100 : 0
                  const hasTasks = total > 0
                  const content = (
                    <>
                      <div className="number-card__top">
                        <span className="number-card__num">{item.number}</span>
                        <div className="number-card__badges">
                          <span className="badge">{item.maxScore} балл{item.maxScore === 1 ? '' : item.maxScore < 5 ? 'а' : 'ов'}</span>
                          {item.answerMode === 'detailed' ? <span className="badge badge--acc">Развёрнутый</span> : null}
                        </div>
                      </div>
                      <strong className="number-card__title">{item.title}</strong>
                      <div className="number-card__meta">
                        {hasTasks ? (
                          <>
                            <span>
                              {solved}/{total} решено
                            </span>
                            <span>{Math.round(percent)}%</span>
                          </>
                        ) : (
                          <span>Задачи появятся в следующем обновлении</span>
                        )}
                      </div>
                      <div className="number-card__bar" aria-hidden="true">
                        <i style={{ width: `${percent}%` }} />
                      </div>
                    </>
                  )
                  return hasTasks ? (
                    <Link
                      key={item.number}
                      to={`/${subject}/tasks?number=${item.number}`}
                      className="number-card card number-card--link"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div key={item.number} className="number-card card number-card--empty">
                      {content}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </section>

      <div className="dash-note card">
        <CheckCircle2 size={18} />
        <p>
          Структура, веса и время взяты из спецификации ЕГЭ {config.examYear}. В банке уже {stats.total} задач
          {stats.total === config.taskCount ? ' — по одной на каждый номер.' : ', полное покрытие номеров появится после загрузки демоверсий.'}
        </p>
        {cart.length > 0 ? (
          <Link to={`/${subject}/builder`} className="btn btn--sm btn--soft">
            В варианте: {cart.length}
          </Link>
        ) : null}
      </div>

    </div>
  )
}
