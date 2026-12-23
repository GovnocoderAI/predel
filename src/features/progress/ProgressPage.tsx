import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ListChecks,
  Play,
  RefreshCw,
  Target,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { SubjectPack, Task } from '../../content/schema'
import { loadSubjectPack } from '../../lib/content'
import { SUBJECTS, formatDuration, getSubject, isSubjectId, type SubjectId } from '../../lib/subjects'
import { computeAttemptResult } from '../../lib/variants'
import { useProgress } from '../../stores/progress'
import { useVariants } from '../../stores/variants'
import './progress.css'

const SUBJECT_IDS: SubjectId[] = ['math', 'physics', 'informatics']

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function statusLabel(status: string): string {
  if (status === 'correct') return 'Верно'
  if (status === 'incorrect') return 'Ошибка'
  if (status === 'self') return 'Оценено'
  if (status === 'manual') return 'Просмотрено'
  return '—'
}

export function ProgressPage() {
  const progress = useProgress((state) => state.tasks)
  const attempts = useVariants((state) => state.attempts)
  const [packs, setPacks] = useState<Record<SubjectId, SubjectPack> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const loaded = await Promise.all(SUBJECT_IDS.map((subject) => loadSubjectPack(subject)))
      setPacks({ math: loaded[0]!, physics: loaded[1]!, informatics: loaded[2]! })
    } catch {
      setError('Не удалось загрузить банк задач для статистики.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const taskMap = useMemo(() => {
    const map = new Map<string, Task>()
    if (packs) {
      for (const pack of Object.values(packs)) {
        for (const task of pack.tasks) map.set(task.id, task)
      }
    }
    return map
  }, [packs])

  const stats = useMemo(() => {
    const entries = Object.entries(progress)
      .map(([taskId, state]) => ({ task: taskMap.get(taskId), state }))
      .filter((item): item is { task: Task; state: NonNullable<typeof item.state> } => Boolean(item.task))
    const totalTasks = packs ? Object.values(packs).reduce((sum, pack) => sum + pack.tasks.length, 0) : 72
    const solved = entries.filter((item) => item.state.solved).length
    const attempted = entries.length
    const errors = entries.filter((item) => !item.state.solved && item.state.lastStatus === 'incorrect').length
    const history = entries.flatMap((item) => item.state.history)
    const checked = history.filter((record) => record.status === 'correct' || record.status === 'incorrect')
    const accuracy = checked.length ? Math.round((checked.filter((record) => record.status === 'correct').length / checked.length) * 100) : 0
    const totalAttempts = entries.reduce((sum, item) => sum + item.state.attempts, 0)
    const subjectStats = SUBJECT_IDS.map((subject) => {
      const pack = packs?.[subject]
      const tasks = pack?.tasks ?? []
      const subjectEntries = entries.filter((item) => item.task.subject === subject)
      const subjectSolved = subjectEntries.filter((item) => item.state.solved).length
      const subjectAttempted = subjectEntries.length
      const percent = tasks.length ? Math.round((subjectSolved / tasks.length) * 100) : 0
      return { subject, config: SUBJECTS[subject], total: tasks.length || SUBJECTS[subject].taskCount, solved: subjectSolved, attempted: subjectAttempted, percent }
    })
    const recent = [...entries].sort((a, b) => b.state.lastAt - a.state.lastAt).slice(0, 8)
    const weak = entries
      .filter((item) => !item.state.solved && item.state.lastStatus === 'incorrect')
      .sort((a, b) => b.state.lastAt - a.state.lastAt)
      .slice(0, 6)
    const recentAttempts = [...attempts].sort((a, b) => b.startedAt - a.startedAt).slice(0, 5)
    return { totalTasks, solved, attempted, errors, accuracy, totalAttempts, subjectStats, recent, weak, recentAttempts }
  }, [progress, taskMap, packs, attempts])

  if (loading) {
    return (
      <div className="container page">
        <div className="progress-skeleton">
          <div className="card progress-skeleton__hero" />
          <div className="progress-summary">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="card progress-skeleton__stat" />
            ))}
          </div>
          <div className="card progress-skeleton__block" />
        </div>
      </div>
    )
  }

  if (error || !packs) {
    return (
      <div className="container page">
        <div className="card progress-error">
          <h1>Не удалось открыть прогресс</h1>
          <p>{error || 'Пакеты задач не найдены.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => void load()}>
            <RefreshCw size={16} />
            Повторить
          </button>
        </div>
      </div>
    )
  }

  const hasData = stats.attempted > 0 || attempts.length > 0
  const percent = stats.totalTasks ? Math.round((stats.solved / stats.totalTasks) * 100) : 0

  return (
    <div className="container page progress-page">
      <div className="bank-head">
        <div>
          <span className="eyebrow">Статистика</span>
          <h1>Прогресс</h1>
          <p>Решённые задачи, точность ответов и история попыток по трём предметам. Данные хранятся в этом браузере.</p>
        </div>
        <div className="bank-head__actions">
          <Link to="/settings" className="btn">
            Экспорт и настройки
          </Link>
        </div>
      </div>

      <section className="progress-hero card">
        <div className="progress-hero__copy">
          <span className="eyebrow">
            <BarChart3 size={14} />
            Общий прогресс
          </span>
          <h2>
            {stats.solved} из {stats.totalTasks} задач решено
          </h2>
          <p>
            {hasData
              ? `Точность проверенных ответов — ${stats.accuracy}%. Всего попыток: ${stats.totalAttempts}. Продолжайте с тем, где больше всего ошибок.`
              : 'Пока нет решённых задач. Начните с банка задач или запустите полный вариант в тренажёре.'}
          </p>
          <div className="progress-bar" role="img" aria-label={`Пройдено ${percent}%`}>
            <i style={{ width: `${percent}%` }} />
          </div>
          <div className="progress-hero__actions">
            <Link to="/math/tasks" className="btn btn--primary">
              <Play size={16} />
              {hasData ? 'Продолжить решать' : 'Открыть банк задач'}
            </Link>
            <Link to="/settings" className="btn btn--ghost">
              Настроить данные
            </Link>
          </div>
        </div>
        <div className="progress-hero__ring" style={{ background: `conic-gradient(var(--acc-2) ${percent * 3.6}deg, var(--ln) 0deg)` }} role="img" aria-label={`Пройдено ${percent}%`}>
          <div>
            <strong>{percent}%</strong>
            <span>всего банка</span>
          </div>
        </div>
      </section>

      <section className="progress-summary" aria-label="Сводка">
        <div className="card progress-stat">
          <span className="progress-stat__icon progress-stat__icon--ok">
            <CheckCircle2 size={19} />
          </span>
          <strong>{stats.solved}</strong>
          <span>решено задач</span>
        </div>
        <div className="card progress-stat">
          <span className="progress-stat__icon progress-stat__icon--acc">
            <Target size={19} />
          </span>
          <strong>{stats.accuracy}%</strong>
          <span>точность ответов</span>
        </div>
        <div className="card progress-stat">
          <span className="progress-stat__icon progress-stat__icon--warn">
            <AlertCircle size={19} />
          </span>
          <strong>{stats.errors}</strong>
          <span>задач с ошибками</span>
        </div>
        <div className="card progress-stat">
          <span className="progress-stat__icon progress-stat__icon--mut">
            <ListChecks size={19} />
          </span>
          <strong>{stats.totalAttempts}</strong>
          <span>всего попыток</span>
        </div>
      </section>

      <section className="progress-subjects" aria-labelledby="progress-subjects-title">
        <div className="progress-section-head">
          <div>
            <span className="eyebrow">По предметам</span>
            <h2 id="progress-subjects-title">Три направления</h2>
          </div>
        </div>
        <div className="progress-subject-grid">
          {stats.subjectStats.map((item) => (
            <article key={item.subject} className="card progress-subject" style={{ '--subject-color': item.config.color } as CSSProperties}>
              <div className="progress-subject__head">
                <div>
                  <h3>{item.config.name}</h3>
                  <p>
                    {item.solved} из {item.total} задач · {formatDuration(item.config.durationMinutes)}
                  </p>
                </div>
                <strong>{item.percent}%</strong>
              </div>
              <div className="progress-subject__bar">
                <i style={{ width: `${item.percent}%` }} />
              </div>
              <div className="progress-subject__foot">
                <span>Попыток: {item.attempted}</span>
                <Link to={`/${item.subject}`} className="btn btn--sm">
                  К предмету
                  <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {hasData ? (
        <div className="progress-columns">
          <section className="progress-block" aria-labelledby="progress-recent-title">
            <div className="progress-section-head">
              <div>
                <span className="eyebrow">Активность</span>
                <h2 id="progress-recent-title">Последние действия</h2>
              </div>
            </div>
            <div className="card progress-list">
              {stats.recent.map(({ task, state }) => (
                <Link key={task.id} to={`/${task.subject}/task/${task.id}`} className="progress-row">
                  <span className="progress-row__num">{task.number}</span>
                  <div className="progress-row__body">
                    <strong>{task.title}</strong>
                    <small>
                      {getSubject(task.subject).name} · попыток: {state.attempts} · {formatDate(state.lastAt)}
                    </small>
                  </div>
                  <span className={`badge ${state.solved ? 'badge--ok' : state.lastStatus === 'incorrect' ? 'badge--warn' : 'badge--acc'}`}>
                    {state.solved ? 'Решено' : statusLabel(state.lastStatus)}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section className="progress-block" aria-labelledby="progress-weak-title">
            <div className="progress-section-head">
              <div>
                <span className="eyebrow">Точки роста</span>
                <h2 id="progress-weak-title">Слабые места</h2>
              </div>
              <Link to="/math/tasks?status=errors" className="btn btn--sm btn--ghost">
                Все ошибки
              </Link>
            </div>
            {stats.weak.length === 0 ? (
              <div className="card progress-empty progress-empty--small">
                <CheckCircle2 size={22} />
                <p>Ошибок в последних попытках нет. Отличный момент, чтобы собрать новый вариант.</p>
              </div>
            ) : (
              <div className="card progress-list">
                {stats.weak.map(({ task }) => (
                  <Link key={task.id} to={`/${task.subject}/task/${task.id}`} className="progress-row">
                    <span className="progress-row__num progress-row__num--warn">{task.number}</span>
                    <div className="progress-row__body">
                      <strong>{task.title}</strong>
                      <small>
                        {getSubject(task.subject).name} · {task.topic}
                      </small>
                    </div>
                    <span className="badge badge--warn">Ошибка</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="card progress-empty">
          <span className="progress-empty__icon">
            <BarChart3 size={24} />
          </span>
          <h2>Статистика появится после первых решений</h2>
          <p>Решите несколько задач в банке или завершите тренировочный вариант — здесь появятся точность, слабые темы и история попыток.</p>
          <div className="progress-empty__actions">
            <Link to="/math/tasks" className="btn btn--primary">
              Открыть банк задач
            </Link>
            <Link to="/math/trainer" className="btn">
              Начать тренировку
            </Link>
          </div>
        </div>
      )}

      {stats.recentAttempts.length > 0 ? (
        <section className="progress-block" aria-labelledby="progress-attempts-title">
          <div className="progress-section-head">
            <div>
              <span className="eyebrow">Тренажёр</span>
              <h2 id="progress-attempts-title">Последние попытки</h2>
            </div>
          </div>
          <div className="card progress-list">
            {stats.recentAttempts.map((attempt) => {
              const pack = isSubjectId(attempt.subject) ? packs[attempt.subject] : null
              const result = pack ? computeAttemptResult(attempt, pack.tasks) : null
              return (
                <Link key={attempt.id} to={`/${attempt.subject}/attempt/${attempt.id}`} className="progress-row">
                  <span className="progress-row__num">{attempt.taskIds.length}</span>
                  <div className="progress-row__body">
                    <strong>{attempt.name}</strong>
                    <small>
                      {getSubject(attempt.subject).name} · {formatDate(attempt.startedAt)} ·{' '}
                      {attempt.status === 'finished' ? `${result?.primaryScore ?? 0} из ${result?.maxPrimary ?? 0} баллов` : 'не завершена'}
                    </small>
                  </div>
                  <span className={`badge ${attempt.status === 'finished' ? 'badge--ok' : 'badge--acc'}`}>
                    {attempt.status === 'finished' ? 'Завершена' : 'В процессе'}
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      ) : null}
    </div>
  )
}
