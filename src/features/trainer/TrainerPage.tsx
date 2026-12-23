import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  History,
  LayoutGrid,
  ListChecks,
  Play,
  RefreshCw,
  Target,
  Timer,
  Trash2,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { formatDuration, getSubject, type SubjectId } from '../../lib/subjects'
import { useSubjectPack } from '../../lib/useSubjectPack'
import {
  computeAttemptResult,
  defaultVariantName,
  formatClock,
  generateTaskIds,
  type Attempt,
  type SavedVariant,
} from '../../lib/variants'
import { useVariants } from '../../stores/variants'
import './trainer.css'

type OutletContext = { subject: SubjectId }

function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function TrainerPage() {
  const { subject } = useOutletContext<OutletContext>()
  const config = getSubject(subject)
  const navigate = useNavigate()
  const { pack, loading, error } = useSubjectPack(subject)
  const tasks = pack?.tasks ?? []
  const attempts = useVariants((state) => state.attempts)
  const variants = useVariants((state) => state.variants)
  const startAttempt = useVariants((state) => state.startAttempt)
  const deleteAttempt = useVariants((state) => state.deleteAttempt)

  const subjectAttempts = useMemo(
    () => attempts.filter((attempt) => attempt.subject === subject).sort((a, b) => b.startedAt - a.startedAt),
    [attempts, subject],
  )
  const activeAttempts = subjectAttempts.filter((attempt) => attempt.status === 'in_progress')
  const finishedAttempts = subjectAttempts.filter((attempt) => attempt.status === 'finished').slice(0, 8)
  const subjectVariants = useMemo(
    () => variants.filter((variant) => variant.subject === subject).sort((a, b) => b.createdAt - a.createdAt),
    [variants, subject],
  )

  function startFullVariant() {
    if (tasks.length === 0) return
    const taskIds = generateTaskIds(subject, tasks, { mode: 'full', seed: Math.floor(Math.random() * 1_000_000) + 1 })
    const attemptId = startAttempt({
      subject,
      name: defaultVariantName(subject),
      taskIds,
      durationMinutes: config.durationMinutes,
    })
    navigate(`/${subject}/attempt/${attemptId}`)
  }

  function startFromVariant(variant: SavedVariant) {
    const attemptId = startAttempt({
      subject,
      name: variant.name,
      taskIds: variant.taskIds,
      durationMinutes: variant.durationMinutes,
      variantId: variant.id,
    })
    navigate(`/${subject}/attempt/${attemptId}`)
  }

  if (loading) {
    return (
      <div className="container page">
        <div className="trainer-skeleton">
          <div className="card trainer-skeleton__hero" />
          <div className="card trainer-skeleton__block" />
        </div>
      </div>
    )
  }

  if (error || !pack) {
    return (
      <div className="container page">
        <div className="card trainer-error">
          <h1>Не удалось открыть тренажёр</h1>
          <p>{error ?? 'Пакет контента не найден.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            <RefreshCw size={16} />
            Повторить
          </button>
        </div>
      </div>
    )
  }

  const part1 = config.numbers.filter((item) => item.part === 1).length
  const part2 = config.numbers.filter((item) => item.part === 2).length

  return (
    <div className="container page trainer">
      <div className="bank-head">
        <div>
          <span className="eyebrow">{config.name} · ЕГЭ {config.examYear}</span>
          <h1>Тренажёр экзамена</h1>
          <p>Полный вариант с таймером, навигацией по заданиям и бланком ответов. После завершения — разбор по номерам и работа над ошибками.</p>
        </div>
        <div className="bank-head__actions">
          <Link to={`/${subject}/builder`} className="btn">
            <LayoutGrid size={16} />
            Свой вариант
          </Link>
        </div>
      </div>

      <section className="trainer-hero card">
        <div className="trainer-hero__copy">
          <span className="eyebrow">
            <Timer size={14} />
            Экзаменационный режим
          </span>
          <h2>Проверь себя в формате настоящего ЕГЭ</h2>
          <p>
            {config.taskCount} заданий из банка предмета, {formatDuration(config.durationMinutes)} на выполнение и{' '}
            {config.maxPrimary} первичных баллов. Первая часть проверяется автоматически, развёрнутые ответы — по критериям.
          </p>
          <div className="trainer-hero__stats">
            <div>
              <strong>{config.taskCount}</strong>
              <span>заданий</span>
            </div>
            <div>
              <strong>{config.durationMinutes}</strong>
              <span>минут</span>
            </div>
            <div>
              <strong>{config.maxPrimary}</strong>
              <span>первичных баллов</span>
            </div>
          </div>
          <button type="button" className="btn btn--primary btn--lg" onClick={startFullVariant} disabled={tasks.length === 0}>
            <Play size={18} />
            Начать полный вариант
          </button>
        </div>
        <div className="trainer-hero__panel">
          <div className="trainer-exam-row">
            <span className="trainer-exam-row__num">1</span>
            <div>
              <strong>Часть 1</strong>
              <small>{part1} заданий с кратким ответом</small>
            </div>
            <span className="badge badge--ok">Автопроверка</span>
          </div>
          <div className="trainer-exam-row">
            <span className="trainer-exam-row__num trainer-exam-row__num--acc">2</span>
            <div>
              <strong>Часть 2</strong>
              <small>{part2} заданий с развёрнутым ответом</small>
            </div>
            <span className="badge badge--acc">По критериям</span>
          </div>
          <div className="trainer-exam-row">
            <span className="trainer-exam-row__num trainer-exam-row__num--teal">
              <Target size={16} />
            </span>
            <div>
              <strong>Работа над ошибками</strong>
              <small>После результата можно собрать вариант только из ошибок</small>
            </div>
          </div>
        </div>
      </section>

      {activeAttempts.length > 0 ? (
        <section className="trainer-block" aria-labelledby="trainer-active-title">
          <div className="trainer-block__head">
            <div>
              <span className="eyebrow">Не завершено</span>
              <h2 id="trainer-active-title">Активные попытки</h2>
            </div>
          </div>
          <div className="trainer-list">
            {activeAttempts.map((attempt) => {
              const remaining = attempt.startedAt + attempt.durationMinutes * 60_000 - Date.now()
              const answered = Object.values(attempt.answers).filter((answer) => answer.raw?.trim() || (answer.choice && answer.choice.length > 0) || answer.notes?.trim()).length
              return (
                <article key={attempt.id} className="trainer-item card trainer-item--active">
                  <span className="trainer-item__icon">
                    <Timer size={19} />
                  </span>
                  <div className="trainer-item__body">
                    <strong>{attempt.name}</strong>
                    <small>
                      {attempt.taskIds.length} задач · начат {formatDateTime(attempt.startedAt)} · осталось {formatClock(remaining)} · отмечено {answered}
                    </small>
                  </div>
                  <span className="badge badge--acc">В процессе</span>
                  <div className="trainer-item__actions">
                    <button type="button" className="btn btn--primary btn--sm" onClick={() => navigate(`/${subject}/attempt/${attempt.id}`)}>
                      <Play size={14} />
                      Продолжить
                    </button>
                    <button type="button" className="btn btn--ghost btn--sm trainer-item__delete" aria-label={`Удалить попытку ${attempt.name}`} onClick={() => deleteAttempt(attempt.id)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      ) : null}

      <div className="trainer-columns">
        <section className="trainer-block" aria-labelledby="trainer-saved-title">
          <div className="trainer-block__head">
            <div>
              <span className="eyebrow">Из конструктора</span>
              <h2 id="trainer-saved-title">Мои варианты</h2>
            </div>
            <Link to={`/${subject}/builder`} className="btn btn--sm btn--ghost">
              Собрать ещё
              <ArrowRight size={14} />
            </Link>
          </div>
          {subjectVariants.length === 0 ? (
            <div className="card trainer-empty">
              <span className="trainer-empty__icon">
                <BookOpen size={22} />
              </span>
              <h3>Сохранённых вариантов пока нет</h3>
              <p>Соберите вариант по структуре экзамена или из нужных номеров — он появится здесь и запустится в один клик.</p>
              <Link to={`/${subject}/builder`} className="btn btn--sm">
                Открыть конструктор
              </Link>
            </div>
          ) : (
            <div className="trainer-list">
              {subjectVariants.slice(0, 6).map((variant) => (
                <article key={variant.id} className="trainer-item card">
                  <span className="trainer-item__icon trainer-item__icon--teal">
                    <FileText size={19} />
                  </span>
                  <div className="trainer-item__body">
                    <strong>{variant.name}</strong>
                    <small>
                      {variant.taskIds.length} задач · {variant.durationMinutes} мин · {formatDateTime(variant.createdAt)}
                    </small>
                  </div>
                  <div className="trainer-item__actions">
                    <button type="button" className="btn btn--primary btn--sm" onClick={() => startFromVariant(variant)}>
                      <Play size={14} />
                      Начать
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="trainer-block" aria-labelledby="trainer-history-title">
          <div className="trainer-block__head">
            <div>
              <span className="eyebrow">Результаты</span>
              <h2 id="trainer-history-title">История попыток</h2>
            </div>
          </div>
          {finishedAttempts.length === 0 ? (
            <div className="card trainer-empty">
              <span className="trainer-empty__icon trainer-empty__icon--orange">
                <History size={22} />
              </span>
              <h3>Здесь появится история</h3>
              <p>Завершите первую попытку, и тренажёр покажет баллы, ошибки и темы, которые стоит повторить.</p>
            </div>
          ) : (
            <div className="trainer-list">
              {finishedAttempts.map((attempt: Attempt) => {
                const result = computeAttemptResult(attempt, tasks)
                return (
                  <article key={attempt.id} className="trainer-item card">
                    <span className="trainer-item__icon trainer-item__icon--orange">
                      <CheckCircle2 size={19} />
                    </span>
                    <div className="trainer-item__body">
                      <strong>{attempt.name}</strong>
                      <small>
                        {formatDateTime(attempt.finishedAt ?? attempt.startedAt)} · {result.primaryScore} из {result.maxPrimary} первичных баллов
                      </small>
                    </div>
                    <div className="trainer-item__actions">
                      <Link to={`/${subject}/attempt/${attempt.id}`} className="btn btn--sm">
                        Результат
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>

      <section className="trainer-guide" aria-label="Как проходит тренировка">
        <article className="card trainer-guide__card">
          <span className="trainer-guide__icon">
            <Clock size={19} />
          </span>
          <h3>Таймер и навигация</h3>
          <p>Время идёт как на экзамене. Отмечайте сложные задания флажком и возвращайтесь к ним через панель номеров.</p>
        </article>
        <article className="card trainer-guide__card">
          <span className="trainer-guide__icon trainer-guide__icon--teal">
            <ListChecks size={19} />
          </span>
          <h3>Проверка по частям</h3>
          <p>Краткие ответы проверяются сразу после завершения. Развёрнутые решения оцениваются по критериям с эталоном.</p>
        </article>
        <article className="card trainer-guide__card">
          <span className="trainer-guide__icon trainer-guide__icon--orange">
            <Target size={19} />
          </span>
          <h3>Работа над ошибками</h3>
          <p>В результате можно собрать новый вариант только из заданий, где были ошибки или пропуски.</p>
        </article>
      </section>
    </div>
  )
}
