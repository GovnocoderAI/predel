import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  ListChecks,
  Play,
  RefreshCw,
  Target,
  X,
} from 'lucide-react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { RichText } from '../../components/RichText'
import { TaskFigure } from '../../components/TaskFigure'
import { checkAnswer } from '../../lib/answers'
import { getExamNumber, getSubject, type SubjectId } from '../../lib/subjects'
import { useSubjectPack } from '../../lib/useSubjectPack'
import {
  answerIsFilled,
  computeAttemptResult,
  formatClock,
  mistakeTaskIds,
  userAnswerText,
  type Attempt,
  type AttemptItemResult,
  type AttemptResult,
} from '../../lib/variants'
import type { Task } from '../../content/schema'
import { useProgress } from '../../stores/progress'
import { useVariants } from '../../stores/variants'
import './attempt.css'

type OutletContext = { subject: SubjectId }

function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function statusLabel(status: AttemptItemResult['status']): string {
  if (status === 'correct') return 'Верно'
  if (status === 'incorrect') return 'Неверно'
  if (status === 'unanswered') return 'Нет ответа'
  if (status === 'self') return 'Оценено'
  return 'Ждёт проверки'
}

export function AttemptPage() {
  const { subject } = useOutletContext<OutletContext>()
  const { attemptId } = useParams()
  const { pack, loading, error } = useSubjectPack(subject)
  const attempt = useVariants((state) => state.attempts.find((item) => item.id === attemptId))

  if (loading) {
    return (
      <div className="container page">
        <div className="card attempt-missing">
          <RefreshCw size={22} />
          <h1>Загружаем попытку…</h1>
        </div>
      </div>
    )
  }

  if (error || !pack) {
    return (
      <div className="container page">
        <div className="card attempt-missing">
          <span className="attempt-missing__icon">
            <AlertCircle size={24} />
          </span>
          <h1>Не удалось загрузить задания</h1>
          <p>{error ?? 'Пакет контента не найден.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            <RefreshCw size={16} />
            Повторить
          </button>
        </div>
      </div>
    )
  }

  if (!attempt || attempt.subject !== subject) {
    return (
      <div className="container page">
        <div className="card attempt-missing">
          <span className="attempt-missing__icon">
            <AlertCircle size={24} />
          </span>
          <h1>Попытка не найдена</h1>
          <p>Возможно, она была удалена или ссылка устарела. Начните новый вариант в тренажёре.</p>
          <Link to={`/${subject}/trainer`} className="btn btn--primary">
            <ArrowLeft size={16} />
            К тренажёру
          </Link>
        </div>
      </div>
    )
  }

  if (attempt.taskIds.length === 0) {
    return (
      <div className="container page">
        <div className="card attempt-missing">
          <h1>В попытке нет заданий</h1>
          <Link to={`/${subject}/trainer`} className="btn btn--primary">
            К тренажёру
          </Link>
        </div>
      </div>
    )
  }

  if (attempt.status === 'finished') {
    return <ExamResult key={`result-${attempt.id}`} attempt={attempt} tasks={pack.tasks} subject={subject} />
  }

  return <ExamRunner key={`run-${attempt.id}`} attempt={attempt} tasks={pack.tasks} subject={subject} />
}

type RunnerProps = {
  attempt: Attempt
  tasks: Task[]
  subject: SubjectId
}

function ExamRunner({ attempt, tasks, subject }: RunnerProps) {
  const config = getSubject(subject)
  const updateAnswer = useVariants((state) => state.updateAnswer)
  const setCurrent = useVariants((state) => state.setCurrent)
  const toggleFlag = useVariants((state) => state.toggleFlag)
  const finishAttempt = useVariants((state) => state.finishAttempt)
  const recordAttempt = useProgress((state) => state.recordAttempt)
  const [now, setNow] = useState(() => Date.now())
  const [confirmOpen, setConfirmOpen] = useState(false)
  const finishRef = useRef(false)
  const attemptRef = useRef(attempt)
  attemptRef.current = attempt

  const taskById = useMemo(() => new Map(tasks.map((task) => [task.id, task])), [tasks])
  const examTasks = useMemo(
    () => attempt.taskIds.map((id) => taskById.get(id)).filter((task): task is Task => Boolean(task)),
    [attempt.taskIds, taskById],
  )
  const index = Math.max(0, Math.min(attempt.current, examTasks.length - 1))
  const task = examTasks[index]
  const answer = task ? (attempt.answers[task.id] ?? {}) : {}
  const remaining = Math.max(0, attempt.startedAt + attempt.durationMinutes * 60_000 - now)
  const answeredCount = examTasks.filter((item) => answerIsFilled(item, attempt.answers[item.id])).length

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const finish = useCallback(() => {
    if (finishRef.current) return
    finishRef.current = true
    const current = attemptRef.current
    for (const item of examTasks) {
      if (item.answer.kind === 'detailed') continue
      const user = current.answers[item.id]
      const raw = item.answer.kind === 'choice' ? (user?.choice ?? []) : (user?.raw ?? '')
      const checked = checkAnswer(item.answer, raw)
      if (checked.status === 'correct' || checked.status === 'incorrect') {
        recordAttempt(item.id, { status: checked.status, answer: userAnswerText(item, user) })
      }
    }
    finishAttempt(current.id)
  }, [examTasks, finishAttempt, recordAttempt])

  useEffect(() => {
    if (remaining <= 0 && !finishRef.current) finish()
  }, [finish, remaining])

  if (!task) {
    return (
      <div className="container page">
        <div className="card attempt-missing">
          <h1>Задания попытки не найдены</h1>
          <Link to={`/${subject}/trainer`} className="btn btn--primary">К тренажёру</Link>
        </div>
      </div>
    )
  }

  const examNumber = getExamNumber(subject, task.number)
  const flagged = Boolean(answer.flagged)
  const lowTime = remaining <= 5 * 60_000
  const choiceSpec = task.answer.kind === 'choice' ? task.answer : null

  function setRaw(value: string) {
    if (!task) return
    if (task.answer.kind === 'detailed') updateAnswer(attempt.id, task.id, { notes: value })
    else updateAnswer(attempt.id, task.id, { raw: value })
  }

  function toggleChoice(value: string) {
    if (!task || task.answer.kind !== 'choice') return
    const previous = answer.choice ?? []
    if (task.answer.multi) {
      updateAnswer(attempt.id, task.id, {
        choice: previous.includes(value) ? previous.filter((item) => item !== value) : [...previous, value],
      })
    } else {
      updateAnswer(attempt.id, task.id, { choice: [value] })
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (index < examTasks.length - 1) setCurrent(attempt.id, index + 1)
    else setConfirmOpen(true)
  }

  return (
    <div className="container page exam">
      <div className="exam-top card">
        <div className="exam-top__main">
          <div className="exam-top__title">
            <span className="eyebrow">{config.name} · тренировка</span>
            <h1>{attempt.name}</h1>
          </div>
          <div className="exam-top__timer-wrap">
            <div className={`exam-timer${lowTime ? ' is-low' : ''}`} role="timer" aria-label="Оставшееся время">
              <Clock size={17} />
              {formatClock(remaining)}
            </div>
            <button type="button" className="btn btn--sm exam-top__finish" onClick={() => setConfirmOpen(true)}>
              Завершить
            </button>
          </div>
        </div>
        <div className="exam-top__progress">
          <div className="exam-progress">
            <i style={{ width: `${examTasks.length ? (answeredCount / examTasks.length) * 100 : 0}%` }} />
          </div>
          <span>
            Отмечено {answeredCount} из {examTasks.length}
          </span>
        </div>
      </div>

      <div className="exam-layout">
        <aside className="exam-nav card" aria-label="Навигация по заданиям">
          <div className="exam-nav__head">
            <h2>Задания</h2>
            <span className="badge">{examTasks.length}</span>
          </div>
          <div className="exam-nav__grid">
            {examTasks.map((item, itemIndex) => {
              const itemAnswer = attempt.answers[item.id]
              const filled = answerIsFilled(item, itemAnswer)
              const itemFlag = Boolean(itemAnswer?.flagged)
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`exam-nav__btn${itemIndex === index ? ' is-current' : ''}${filled ? ' is-answered' : ''}${itemFlag ? ' is-flagged' : ''}`}
                  onClick={() => setCurrent(attempt.id, itemIndex)}
                  aria-label={`Задание ${item.number}${filled ? ', есть ответ' : ''}${itemFlag ? ', отмечено' : ''}`}
                  aria-current={itemIndex === index ? 'true' : undefined}
                >
                  <span>{item.number}</span>
                  {itemFlag ? <Flag size={11} /> : null}
                </button>
              )
            })}
          </div>
          <div className="exam-nav__legend">
            <span><i className="is-answered" /> есть ответ</span>
            <span><i className="is-current" /> текущее</span>
            <span><Flag size={11} /> отмечено</span>
          </div>
        </aside>

        <form className="exam-question card" onSubmit={onSubmit}>
          <div className="exam-question__meta">
            <span className="task-head__num">Задание {task.number}</span>
            <span className="badge">{examNumber?.title ?? task.topic}</span>
            <span className="badge">Часть {examNumber?.part ?? 1}</span>
            <span className="badge">{examNumber?.maxScore ?? 1} балл.</span>
            {task.answer.kind === 'detailed' ? <span className="badge badge--acc">Развёрнутый ответ</span> : <span className="badge badge--ok">Краткий ответ</span>}
          </div>
          <h2>{task.title}</h2>
          <RichText content={task.statement} className="exam-question__text" />
          {task.figure ? <TaskFigure id={task.figure} /> : null}

          <div className="exam-answer">
            <div className="exam-answer__label">
              {task.answer.kind === 'detailed' ? 'Заметки к решению' : 'Ответ'}
              {task.answer.kind === 'detailed' ? <span>необязательно, пригодится при самопроверке</span> : null}
            </div>

            {task.answer.kind === 'detailed' ? (
              <>
                <textarea
                  className="textarea exam-answer__notes"
                  value={answer.notes ?? ''}
                  onChange={(event) => setRaw(event.target.value)}
                  placeholder="Краткий план решения или ключевые шаги…"
                  rows={6}
                  aria-label="Заметки к решению"
                />
                <p className="exam-answer__hint">
                  Полное решение запишите на бумаге или на доске. После завершения попытки откроется эталон и критерии оценивания.
                </p>
              </>
            ) : choiceSpec ? (
              <fieldset className="exam-choice-group">
                <legend className="sr-only">{choiceSpec.multi ? 'Выберите все верные варианты' : 'Выберите один вариант'}</legend>
                <div className="exam-choice-list">
                  {choiceSpec.options.map((option, optionIndex) => {
                    const checked = (answer.choice ?? []).includes(option.value)
                    return (
                      <label key={option.value} className={`exam-choice${checked ? ' is-checked' : ''}`}>
                        <input
                          type={choiceSpec.multi ? 'checkbox' : 'radio'}
                          name={`exam-${attempt.id}-${task.id}`}
                          value={option.value}
                          checked={checked}
                          onChange={() => toggleChoice(option.value)}
                        />
                        <span className="exam-choice__mark" aria-hidden="true">
                          {checked ? <Check size={13} /> : String.fromCharCode(1040 + optionIndex)}
                        </span>
                        <span>{option.label}</span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            ) : (
              <input
                className="input exam-answer__input"
                type="text"
                inputMode={task.answer.kind === 'numeric' ? 'decimal' : 'text'}
                autoComplete="off"
                spellCheck={false}
                value={answer.raw ?? ''}
                onChange={(event) => setRaw(event.target.value)}
                placeholder={task.answer.kind === 'numeric' ? 'Например, 12,5' : task.answer.kind === 'sequence' ? 'Например, 12 34' : 'Введите ответ'}
                aria-label="Ответ"
              />
            )}
          </div>

          <div className="exam-question__footer">
            <button type="button" className="btn" onClick={() => setCurrent(attempt.id, index - 1)} disabled={index === 0}>
              <ArrowLeft size={15} />
              Назад
            </button>
            <button
              type="button"
              className={`btn exam-flag${flagged ? ' btn--soft' : ''}`}
              onClick={() => toggleFlag(attempt.id, task.id)}
              aria-pressed={flagged}
            >
              <Flag size={15} />
              {flagged ? 'Снять отметку' : 'Отметить'}
            </button>
            <span className="exam-question__pos">
              {index + 1} / {examTasks.length}
            </span>
            {index < examTasks.length - 1 ? (
              <button type="submit" className="btn btn--primary">
                Следующее
                <ArrowRight size={15} />
              </button>
            ) : (
              <button type="submit" className="btn btn--primary">
                Завершить работу
                <Check size={15} />
              </button>
            )}
          </div>
        </form>
      </div>

      {confirmOpen ? (
        <div className="exam-modal" role="dialog" aria-modal="true" aria-labelledby="exam-finish-title">
          <div className="card exam-modal__card">
            <span className="exam-modal__icon">
              <AlertCircle size={22} />
            </span>
            <h2 id="exam-finish-title">Завершить тренировку?</h2>
            <p>
              Отмечено {answeredCount} из {examTasks.length} заданий.
              {answeredCount < examTasks.length ? ` Без ответа осталось ${examTasks.length - answeredCount}.` : ' Все задания отмечены.'}
              {' '}После завершения изменить ответы уже не получится.
            </p>
            <div className="exam-modal__actions">
              <button type="button" className="btn" onClick={() => setConfirmOpen(false)}>
                Вернуться к заданиям
              </button>
              <button type="button" className="btn btn--primary" onClick={finish}>
                Завершить и проверить
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

type ResultProps = {
  attempt: Attempt
  tasks: Task[]
  subject: SubjectId
}

function DetailedReview({
  item,
  attempt,
  onSave,
}: {
  item: AttemptItemResult
  attempt: Attempt
  onSave: (taskId: string, score: number, criteria: string[]) => void
}) {
  const task = item.task
  const answerSpec = task.answer
  const stored = attempt.answers[task.id]
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    Object.fromEntries((stored?.criteria ?? []).map((id) => [id, true])),
  )
  const [savedScore, setSavedScore] = useState<number | undefined>(stored?.selfScore)
  if (answerSpec.kind !== 'detailed') return null
  const criteria = answerSpec.criteria
  const score = criteria.reduce((sum, criterion) => sum + (checked[criterion.id] ? criterion.points : 0), 0)

  function toggle(id: string) {
    setChecked((current) => ({ ...current, [id]: !current[id] }))
    setSavedScore(undefined)
  }

  function save() {
    onSave(
      task.id,
      score,
      criteria.filter((criterion) => checked[criterion.id]).map((criterion) => criterion.id),
    )
    setSavedScore(score)
  }

  return (
    <div className="review-detailed">
      {stored?.notes?.trim() ? (
        <div className="review-answer-row">
          <span>Твои заметки</span>
          <p>{stored.notes.trim()}</p>
        </div>
      ) : null}
      <details className="review-details">
        <summary>
          <BookOpen size={15} />
          Показать эталон и критерии
        </summary>
        <div className="review-solution">
          <ol className="solution-steps">
            {task.solution.map((step, stepIndex) => (
              <li key={`${step.title}-${stepIndex}`} className="solution-step">
                <span className="solution-step__num" aria-hidden="true">{stepIndex + 1}</span>
                <div className="solution-step__body">
                  <h3>{step.title}</h3>
                  <RichText content={step.content} />
                </div>
              </li>
            ))}
          </ol>
          <div className="review-reference">
            <span>Эталонный ответ</span>
            <RichText content={answerSpec.reference} />
          </div>
        </div>
      </details>
      <div className="review-criteria">
        <div className="review-criteria__head">
          <div>
            <h3>Критерии оценивания</h3>
            <p>Отметь выполненные пункты и сохрани оценку.</p>
          </div>
          <strong>{score} / {answerSpec.maxScore}</strong>
        </div>
        <div className="review-criteria__list">
          {answerSpec.criteria.map((criterion) => (
            <label key={criterion.id} className={`criteria__item${checked[criterion.id] ? ' is-checked' : ''}`}>
              <input type="checkbox" checked={Boolean(checked[criterion.id])} onChange={() => toggle(criterion.id)} />
              <span className="criteria__check" aria-hidden="true"><Check size={13} /></span>
              <span className="criteria__label">{criterion.label}</span>
              <span className="criteria__points">{criterion.points} балл.</span>
            </label>
          ))}
        </div>
        <div className="review-criteria__footer">
          <span className={savedScore !== undefined ? 'review-criteria__saved' : 'review-criteria__unsaved'}>
            {savedScore !== undefined ? `Оценка сохранена: ${savedScore} из ${answerSpec.maxScore}` : 'Оценка ещё не сохранена'}
          </span>
          <button type="button" className="btn btn--primary btn--sm" onClick={save} disabled={savedScore === score}>
            <CheckCircle2 size={15} />
            Сохранить оценку
          </button>
        </div>
      </div>
    </div>
  )
}

function ExamResult({ attempt, tasks, subject }: ResultProps) {
  const config = getSubject(subject)
  const navigate = useNavigate()
  const updateAnswer = useVariants((state) => state.updateAnswer)
  const startAttempt = useVariants((state) => state.startAttempt)
  const recordSelfScore = useProgress((state) => state.recordSelfScore)
  const result: AttemptResult = useMemo(() => computeAttemptResult(attempt, tasks), [attempt, tasks])
  const wrongIds = useMemo(() => mistakeTaskIds(result), [result])
  const timeSpent = Math.max(0, (attempt.finishedAt ?? Date.now()) - attempt.startedAt)
  const percent = result.maxPrimary > 0 ? Math.round((result.primaryScore / result.maxPrimary) * 100) : 0

  function saveSelfScore(taskId: string, score: number, criteria: string[]) {
    const task = tasks.find((item) => item.id === taskId)
    const maxScore = task ? (getExamNumber(subject, task.number)?.maxScore ?? 0) : score
    updateAnswer(attempt.id, taskId, { selfScore: score, criteria })
    recordSelfScore(taskId, score, maxScore)
  }

  function startMistakes() {
    if (wrongIds.length === 0) return
    const duration = Math.max(15, Math.min(config.durationMinutes, wrongIds.length * 8))
    const attemptId = startAttempt({
      subject,
      name: `${attempt.name}: работа над ошибками`,
      taskIds: wrongIds,
      durationMinutes: duration,
    })
    navigate(`/${subject}/attempt/${attemptId}`)
  }

  return (
    <div className="container page result">
      <div className="result-head">
        <div>
          <span className="eyebrow">
            <CheckCircle2 size={14} />
            Попытка завершена
          </span>
          <h1>{attempt.name}</h1>
          <p>
            {config.name} · завершено {formatDateTime(attempt.finishedAt ?? Date.now())} · время в работе {formatClock(timeSpent)}
          </p>
        </div>
        <div className="result-head__actions">
          <Link to={`/${subject}/trainer`} className="btn">
            <ArrowLeft size={16} />
            К тренажёру
          </Link>
          <Link to={`/${subject}/builder`} className="btn">
            Новый вариант
          </Link>
        </div>
      </div>

      <section className="result-summary" aria-label="Итоги попытки">
        <div className="card result-score">
          <span className="result-score__label">Первичный балл</span>
          <strong>{result.primaryScore}</strong>
          <span>из {result.maxPrimary} · {percent}%</span>
        </div>
        <div className="card result-stat">
          <span className="result-stat__icon result-stat__icon--ok"><CheckCircle2 size={18} /></span>
          <strong>{result.correctCount}</strong>
          <span>верных ответов</span>
        </div>
        <div className="card result-stat">
          <span className="result-stat__icon result-stat__icon--warn"><X size={18} /></span>
          <strong>{result.incorrectCount}</strong>
          <span>ошибок</span>
        </div>
        <div className="card result-stat">
          <span className="result-stat__icon result-stat__icon--mut"><ListChecks size={18} /></span>
          <strong>{result.unansweredCount}</strong>
          <span>без ответа</span>
        </div>
        <div className="card result-stat">
          <span className="result-stat__icon result-stat__icon--acc"><BookOpen size={18} /></span>
          <strong>{result.pendingCount}</strong>
          <span>ждут проверки</span>
        </div>
      </section>

      {result.pendingCount > 0 ? (
        <div className="result-note card">
          <AlertCircle size={18} />
          <p>
            Развёрнутые ответы не проверяются автоматически. Откройте задания с пометкой «Ждёт проверки» ниже, сверьте решение с
            эталоном и сохраните оценку по критериям — балл сразу пересчитается.
          </p>
        </div>
      ) : null}

      <section className="card result-numbers" aria-labelledby="result-numbers-title">
        <div className="result-numbers__head">
          <h2 id="result-numbers-title">Результат по номерам</h2>
          <span className="muted">Баллы по каждому заданию</span>
        </div>
        <div className="result-number-grid">
          {result.byNumber.map((item) => {
            const full = item.score >= item.maxScore
            const zero = item.score === 0
            return (
              <div key={item.number} className={`result-number${full ? ' is-full' : zero ? ' is-zero' : ' is-partial'}`}>
                <span>{item.number}</span>
                <strong>{item.score}/{item.maxScore}</strong>
                <small>{item.title}</small>
              </div>
            )
          })}
        </div>
      </section>

      <div className="result-actions">
        <button type="button" className="btn btn--primary btn--lg" onClick={startMistakes} disabled={wrongIds.length === 0}>
          <Target size={17} />
          Работа над ошибками{wrongIds.length > 0 ? ` · ${wrongIds.length}` : ''}
        </button>
        {wrongIds.length === 0 ? <span className="muted">Ошибок и пропусков нет — можно переходить к новому варианту.</span> : null}
      </div>

      <section className="result-review" aria-labelledby="result-review-title">
        <div className="result-review__head">
          <div>
            <span className="eyebrow">Разбор</span>
            <h2 id="result-review-title">Все задания попытки</h2>
          </div>
          <span className="muted">Ответы и эталоны</span>
        </div>
        <div className="review-list">
          {result.items.map((item) => (
            <article key={item.task.id} id={`review-${item.task.id}`} className={`review-item card review-item--${item.status}`}>
              <div className="review-item__head">
                <span className="review-item__num">{item.task.number}</span>
                <div className="review-item__title">
                  <strong>{item.task.title}</strong>
                  <small>{item.task.topic}</small>
                </div>
                <span className={`badge ${item.status === 'correct' || item.status === 'self' ? 'badge--ok' : item.status === 'incorrect' ? 'badge--warn' : 'badge--acc'}`}>
                  {statusLabel(item.status)}
                </span>
                <span className="review-item__score">{item.score} / {item.maxScore}</span>
              </div>

              {item.task.answer.kind === 'detailed' ? (
                <DetailedReview item={item} attempt={attempt} onSave={saveSelfScore} />
              ) : (
                <div className="review-answers">
                  <div className="review-answer-row">
                    <span>Твой ответ</span>
                    <p className={item.userAnswer ? '' : 'is-empty'}>{item.userAnswer || '— ответ не дан'}</p>
                  </div>
                  <div className="review-answer-row review-answer-row--correct">
                    <span>Верный ответ</span>
                    <p>{item.expected}</p>
                  </div>
                  <Link to={`/${subject}/task/${item.task.id}`} className="review-item__link">
                    Открыть задачу с решением
                    <ArrowRight size={14} />
                  </Link>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      <div className="result-footer card">
        <div>
          <h3>Что дальше?</h3>
          <p>Разберите ошибки, закрепите тему в банке задач и соберите новый вариант. Прогресс по решённым заданиям уже сохранён.</p>
        </div>
        <div className="result-footer__actions">
          <Link to={`/${subject}/tasks?status=errors`} className="btn">
            Задачи с ошибками
          </Link>
          <Link to={`/${subject}/builder`} className="btn btn--primary">
            <Play size={15} />
            Собрать новый вариант
          </Link>
        </div>
      </div>
    </div>
  )
}
