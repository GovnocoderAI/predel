import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  Check,
  CheckCircle2,
  ChevronRight,
  LayoutGrid,
  Lightbulb,
  ListChecks,
  PenTool,
  Plus,
  Save,
  X,
} from 'lucide-react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { RichText } from '../../components/RichText'
import { TaskFigure } from '../../components/TaskFigure'
import { answerInputHint, answerPlaceholder, checkAnswer, formatAnswer, type CheckResult } from '../../lib/answers'
import { difficultyLabel } from '../../lib/bank'
import { getExamNumber, getSubject, type SubjectId } from '../../lib/subjects'
import { useSubjectPack } from '../../lib/useSubjectPack'
import { useProgress } from '../../stores/progress'
import './task.css'

type OutletContext = { subject: SubjectId }

function statusText(status: string | undefined): string {
  if (status === 'correct') return 'Верно'
  if (status === 'incorrect') return 'Ошибка'
  if (status === 'self') return 'Оценено по критериям'
  if (status === 'manual') return 'Просмотрено решение'
  return 'Ещё не решалась'
}

export function TaskPage() {
  const { subject } = useOutletContext<OutletContext>()
  const { taskId } = useParams()
  const config = getSubject(subject)
  const { pack, loading, error } = useSubjectPack(subject)
  const progress = useProgress((state) => state.tasks)
  const cart = useProgress((state) => state.cart[subject])
  const recordAttempt = useProgress((state) => state.recordAttempt)
  const recordSelfScore = useProgress((state) => state.recordSelfScore)
  const toggleCart = useProgress((state) => state.toggleCart)

  const tasks = pack?.tasks ?? []
  const sorted = useMemo(
    () => [...tasks].sort((a, b) => a.number - b.number || a.difficulty - b.difficulty || a.id.localeCompare(b.id)),
    [tasks],
  )
  const task = sorted.find((item) => item.id === taskId) ?? null
  const index = task ? sorted.findIndex((item) => item.id === task.id) : -1
  const prevTask = index > 0 ? sorted[index - 1] : null
  const nextTask = index >= 0 && index < sorted.length - 1 ? sorted[index + 1] : null
  const state = task ? progress[task.id] : undefined

  const [answerInput, setAnswerInput] = useState('')
  const [choiceSelected, setChoiceSelected] = useState<string[]>([])
  const [result, setResult] = useState<CheckResult | null>(null)
  const [showSolution, setShowSolution] = useState(false)
  const [criteriaChecked, setCriteriaChecked] = useState<Record<string, boolean>>({})
  const [selfSaved, setSelfSaved] = useState(false)

  useEffect(() => {
    setAnswerInput('')
    setChoiceSelected([])
    setResult(null)
    setShowSolution(false)
    setCriteriaChecked({})
    setSelfSaved(false)
  }, [taskId])

  if (loading) {
    return (
      <div className="container page">
        <div className="task-skeleton">
          <div className="task-skeleton__meta" />
          <div className="card task-skeleton__title" />
          <div className="task-layout">
            <div className="task-main">
              <div className="card task-skeleton__block" />
              <div className="card task-skeleton__block task-skeleton__block--short" />
            </div>
            <div className="card task-skeleton__side" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !pack) {
    return (
      <div className="container page">
        <div className="card task-missing">
          <span className="task-missing__icon">
            <AlertCircle size={24} />
          </span>
          <h1>Не удалось загрузить задачу</h1>
          <p>{error ?? 'Пакет контента не найден.'}</p>
          <Link to={`/${subject}/tasks`} className="btn btn--primary">
            <ArrowLeft size={16} />
            К банку задач
          </Link>
        </div>
      </div>
    )
  }

  if (!task) {
    return (
      <div className="container page">
        <div className="card task-missing">
          <span className="task-missing__icon">
            <AlertCircle size={24} />
          </span>
          <h1>Задача не найдена</h1>
          <p>Такой задачи нет в банке предмета. Возможно, ссылка устарела.</p>
          <Link to={`/${subject}/tasks`} className="btn btn--primary">
            <ArrowLeft size={16} />
            К банку задач
          </Link>
        </div>
      </div>
    )
  }

  const examNumber = getExamNumber(subject, task.number)
  const taskMethods = pack.methods.filter((method) => task.methodIds.includes(method.id))
  const answer = task.answer
  const inCart = cart.includes(task.id)
  const isDetailed = answer.kind === 'detailed'
  const isChoice = answer.kind === 'choice'
  const finalAnswer = formatAnswer(answer)
  const criteriaScore =
    answer.kind === 'detailed'
      ? answer.criteria.reduce((sum, criterion) => sum + (criteriaChecked[criterion.id] ? criterion.points : 0), 0)
      : 0

  function clearResult() {
    if (result) setResult(null)
  }

  function submitAuto(event: FormEvent) {
    event.preventDefault()
    if (!task || task.answer.kind === 'detailed') return
    const raw = task.answer.kind === 'choice' ? choiceSelected : answerInput
    const checked = checkAnswer(task.answer, raw)
    setResult(checked)
    if (checked.status === 'correct' || checked.status === 'incorrect') {
      recordAttempt(task.id, {
        status: checked.status,
        answer: Array.isArray(raw) ? raw.join(',') : raw.trim(),
      })
    }
  }

  function toggleChoice(value: string) {
    if (answer.kind !== 'choice') return
    setResult(null)
    if (answer.multi) {
      setChoiceSelected((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]))
    } else {
      setChoiceSelected([value])
    }
  }

  function toggleCriterion(id: string) {
    setCriteriaChecked((current) => ({ ...current, [id]: !current[id] }))
    setSelfSaved(false)
  }

  function saveSelfScore() {
    if (answer.kind !== 'detailed' || !task) return
    recordSelfScore(task.id, criteriaScore, answer.maxScore)
    setSelfSaved(true)
  }

  return (
    <div className="container page task-page">
      <nav className="breadcrumbs" aria-label="Навигационная цепочка">
        <Link to={`/${subject}/tasks`}>Банк задач</Link>
        <ChevronRight size={14} />
        <Link to={`/${subject}/tasks?number=${task.number}`}>
          Задание {task.number}
        </Link>
        <ChevronRight size={14} />
        <span aria-current="page">{task.title}</span>
      </nav>

      <header className="task-head">
        <div className="task-head__meta">
          <span className="task-head__num">Задание {task.number}</span>
          <span className="badge">{examNumber?.title ?? task.topic}</span>
          <span className="badge">Часть {examNumber?.part ?? 1}</span>
          <span className="badge">{difficultyLabel(task.difficulty)}</span>
          <span className="badge badge--acc">{task.answer.kind === 'detailed' ? 'Развёрнутый ответ' : 'Краткий ответ'}</span>
          {state?.solved ? (
            <span className="badge badge--ok">
              <Check size={12} />
              Решено
            </span>
          ) : null}
        </div>
        <h1>{task.title}</h1>
        <div className="task-head__sub">
          <span>{config.name}</span>
          <span>·</span>
          <span>{task.topic}</span>
          <span>·</span>
          <span>{task.source.label}</span>
        </div>
      </header>

      <div className="task-layout">
        <div className="task-main">
          <section className="card task-statement" aria-labelledby="task-statement-title">
            <div className="task-card-head">
              <h2 id="task-statement-title">Условие</h2>
              <span className="task-card-head__hint">
                {examNumber?.maxScore ?? 1} {(examNumber?.maxScore ?? 1) === 1 ? 'первичный балл' : 'первичных балла'}
              </span>
            </div>
            <RichText content={task.statement} className="task-statement__text" />
            {task.figure ? <TaskFigure id={task.figure} /> : null}
            {task.hint ? (
              <div className="task-hint">
                <Lightbulb size={17} />
                <RichText content={task.hint} />
              </div>
            ) : null}
          </section>

          <section className="card task-answer" aria-labelledby="task-answer-title">
            <div className="task-card-head">
              <h2 id="task-answer-title">{isDetailed ? 'Развёрнутое решение' : 'Твой ответ'}</h2>
              {state?.attempts ? (
                <span className="task-card-head__hint">
                  Попыток: {state.attempts}
                </span>
              ) : null}
            </div>

            {isDetailed && answer.kind === 'detailed' ? (
              <div className="answer-detailed">
                <p className="answer-detailed__text">
                  Запиши полное решение на бумаге или на доске, затем сверь его с эталоном и оцени себя по критериям.
                  Максимальный балл за задание — {answer.maxScore}.
                </p>
                <div className="answer-detailed__actions">
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() => setShowSolution((value) => !value)}
                    aria-expanded={showSolution}
                    aria-controls="task-solution"
                  >
                    <ListChecks size={17} />
                    {showSolution ? 'Скрыть решение и критерии' : 'Показать решение и критерии'}
                  </button>
                  {state?.selfScore !== undefined && state.maxScore ? (
                    <span className="badge badge--acc">
                      Было: {state.selfScore} из {state.maxScore}
                    </span>
                  ) : null}
                </div>
              </div>
            ) : (
              <form className="answer-form" onSubmit={submitAuto} noValidate>
                {isChoice && answer.kind === 'choice' ? (
                  <fieldset className="choice-group">
                    <legend className="field__label">{answer.multi ? 'Выбери все верные варианты' : 'Выбери один вариант'}</legend>
                    <div className="choice-list">
                      {answer.options.map((option, optionIndex) => {
                        const checked = choiceSelected.includes(option.value)
                        return (
                          <label key={option.value} className={`choice-option${checked ? ' is-checked' : ''}`}>
                            <input
                              type={answer.multi ? 'checkbox' : 'radio'}
                              name={`choice-${task.id}`}
                              value={option.value}
                              checked={checked}
                              onChange={() => toggleChoice(option.value)}
                            />
                            <span className="choice-option__mark" aria-hidden="true">
                              {checked ? <Check size={13} /> : String.fromCharCode(1040 + optionIndex)}
                            </span>
                            <span className="choice-option__label">{option.label}</span>
                          </label>
                        )
                      })}
                    </div>
                  </fieldset>
                ) : (
                  <div className="answer-form__row">
                    <div className="field answer-form__field">
                      <label htmlFor="task-answer-input" className="field__label">
                        Ответ
                      </label>
                      <input
                        id="task-answer-input"
                        className="input answer-form__input"
                        type="text"
                        inputMode={answer.kind === 'numeric' ? 'decimal' : 'text'}
                        autoComplete="off"
                        spellCheck={false}
                        value={answerInput}
                        onChange={(event) => {
                          setAnswerInput(event.target.value)
                          clearResult()
                        }}
                        placeholder={answerPlaceholder(answer)}
                        aria-describedby="task-answer-hint"
                      />
                    </div>
                    <button type="submit" className="btn btn--primary answer-form__submit">
                      Проверить ответ
                    </button>
                  </div>
                )}

                {isChoice ? (
                  <div className="answer-form__row answer-form__row--choice">
                    <button type="submit" className="btn btn--primary answer-form__submit">
                      Проверить ответ
                    </button>
                  </div>
                ) : null}

                <p id="task-answer-hint" className="answer-form__hint">
                  {answerInputHint(answer)}
                </p>

                {result ? (
                  <div className={`answer-feedback answer-feedback--${result.status}`} role="status" aria-live="polite">
                    <span className="answer-feedback__icon">
                      {result.status === 'correct' ? (
                        <CheckCircle2 size={19} />
                      ) : result.status === 'incorrect' ? (
                        <X size={19} />
                      ) : (
                        <AlertCircle size={19} />
                      )}
                    </span>
                    <div>
                      <strong>
                        {result.status === 'correct'
                          ? 'Верно'
                          : result.status === 'empty'
                            ? 'Нужен ответ'
                            : result.status === 'manual'
                              ? 'Проверка по критериям'
                              : 'Неверно'}
                      </strong>
                      <p>{result.message}</p>
                    </div>
                  </div>
                ) : null}

                <div className="answer-form__tools">
                  <button
                    type="button"
                    className="btn btn--soft"
                    onClick={() => setShowSolution((value) => !value)}
                    aria-expanded={showSolution}
                    aria-controls="task-solution"
                  >
                    <BookOpen size={16} />
                    {showSolution ? 'Скрыть решение' : 'Показать решение'}
                  </button>
                  {state?.solved ? (
                    <span className="answer-form__solved">
                      <CheckCircle2 size={15} />
                      Задача уже засчитана
                    </span>
                  ) : null}
                </div>
              </form>
            )}
          </section>

          {showSolution ? (
            <section id="task-solution" className="card task-solution" aria-labelledby="task-solution-title">
              <div className="task-card-head">
                <h2 id="task-solution-title">Решение</h2>
                <span className="task-card-head__hint">
                  <BookOpen size={14} /> Пошаговый разбор
                </span>
              </div>
              <ol className="solution-steps">
                {task.solution.map((step, stepIndex) => (
                  <li key={`${step.title}-${stepIndex}`} className="solution-step">
                    <span className="solution-step__num" aria-hidden="true">
                      {stepIndex + 1}
                    </span>
                    <div className="solution-step__body">
                      <h3>{step.title}</h3>
                      <RichText content={step.content} />
                    </div>
                  </li>
                ))}
              </ol>

              {finalAnswer ? (
                <div className="solution-answer">
                  <span>Ответ</span>
                  <strong>{finalAnswer}</strong>
                </div>
              ) : null}

              {answer.kind === 'detailed' ? (
                <div className="criteria">
                  <div className="criteria__head">
                    <div>
                      <h3>Критерии оценивания</h3>
                      <p>Отметь пункты, которые выполнены в твоём решении. Максимум — {answer.maxScore}.</p>
                    </div>
                    <div className="criteria__score" aria-live="polite">
                      <strong>{criteriaScore}</strong>
                      <span>из {answer.maxScore}</span>
                    </div>
                  </div>
                  <div className="criteria__list">
                    {answer.criteria.map((criterion) => (
                      <label key={criterion.id} className={`criteria__item${criteriaChecked[criterion.id] ? ' is-checked' : ''}`}>
                        <input
                          type="checkbox"
                          checked={Boolean(criteriaChecked[criterion.id])}
                          onChange={() => toggleCriterion(criterion.id)}
                        />
                        <span className="criteria__check" aria-hidden="true">
                          <Check size={13} />
                        </span>
                        <span className="criteria__label">{criterion.label}</span>
                        <span className="criteria__points">
                          {criterion.points} {criterion.points === 1 ? 'балл' : 'балла'}
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="criteria__footer">
                    <div className="criteria__reference">
                      <span>Эталонный ответ</span>
                      <RichText content={answer.reference} />
                    </div>
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={saveSelfScore}
                      disabled={selfSaved && state?.selfScore === criteriaScore}
                    >
                      <Save size={16} />
                      {selfSaved ? 'Результат сохранён' : 'Сохранить результат'}
                    </button>
                  </div>
                  {selfSaved ? (
                    <p className="criteria__saved" role="status">
                      Записано: {criteriaScore} из {answer.maxScore}.{' '}
                      {criteriaScore >= answer.maxScore ? 'Задача засчитана.' : 'Можно вернуться к решению и попробовать ещё раз.'}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </section>
          ) : null}
        </div>

        <aside className="task-side" aria-label="Действия с задачей">
          <div className="card task-side__card">
            <button
              type="button"
              className={`btn ${inCart ? 'btn--soft' : 'btn--primary'} task-side__main-btn`}
              onClick={() => toggleCart(subject, task.id)}
              aria-pressed={inCart}
            >
              {inCart ? <Check size={16} /> : <Plus size={16} />}
              {inCart ? 'В варианте' : 'Добавить в вариант'}
            </button>
            <Link to={`/${subject}/builder`} className="btn task-side__main-btn">
              <LayoutGrid size={16} />
              Собрать вариант
            </Link>
            <Link to={`/boards/task-${task.id}`} className="btn task-side__main-btn">
              <PenTool size={16} />
              Открыть доску
            </Link>
            {task.sectionPreset ? (
              <Link to={`/sections?task=${task.id}`} className="btn task-side__main-btn">
                <Box size={16} />
                Построить сечение
              </Link>
            ) : null}
          </div>

          <div className="card task-side__card task-side__info">
            <h3>О задаче</h3>
            <dl>
              <div>
                <dt>Номер</dt>
                <dd>{task.number}</dd>
              </div>
              <div>
                <dt>Часть</dt>
                <dd>{examNumber?.part ?? 1}</dd>
              </div>
              <div>
                <dt>Баллы</dt>
                <dd>{examNumber?.maxScore ?? 1}</dd>
              </div>
              <div>
                <dt>Сложность</dt>
                <dd>{difficultyLabel(task.difficulty)}</dd>
              </div>
              <div>
                <dt>Статус</dt>
                <dd>{statusText(state?.lastStatus)}</dd>
              </div>
              <div>
                <dt>Попыток</dt>
                <dd>{state?.attempts ?? 0}</dd>
              </div>
            </dl>
            {task.tags.length > 0 ? (
              <div className="task-side__tags">
                {task.tags.map((tag) => (
                  <Link key={tag} to={`/${subject}/tasks?tag=${encodeURIComponent(tag)}`} className="tag">
                    {tag}
                  </Link>
                ))}
              </div>
            ) : null}
            {taskMethods.length > 0 ? (
              <div className="task-side__methods">
                <h4>Методы решения</h4>
                {taskMethods.map((method) => (
                  <Link key={method.id} to={`/${subject}/methods/${method.id}`}>
                    {method.title}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          <div className="task-side__nav">
            {prevTask ? (
              <Link to={`/${subject}/task/${prevTask.id}`} className="card task-nav-card">
                <span>
                  <ArrowLeft size={14} /> Предыдущая
                </span>
                <strong>
                  № {prevTask.number} · {prevTask.title}
                </strong>
              </Link>
            ) : (
              <div className="card task-nav-card is-disabled">
                <span>
                  <ArrowLeft size={14} /> Предыдущая
                </span>
                <strong>Это первая задача</strong>
              </div>
            )}
            {nextTask ? (
              <Link to={`/${subject}/task/${nextTask.id}`} className="card task-nav-card task-nav-card--next">
                <span>
                  Следующая <ArrowRight size={14} />
                </span>
                <strong>
                  № {nextTask.number} · {nextTask.title}
                </strong>
              </Link>
            ) : (
              <div className="card task-nav-card task-nav-card--next is-disabled">
                <span>
                  Следующая <ArrowRight size={14} />
                </span>
                <strong>Это последняя задача</strong>
              </div>
            )}
          </div>

          <Link to={`/${subject}/tasks?number=${task.number}`} className="task-side__back">
            <ArrowLeft size={15} />
            Все задачи задания {task.number}
          </Link>
        </aside>
      </div>
    </div>
  )
}
