import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  FileText,
  LayoutGrid,
  Link2,
  Play,
  RefreshCw,
  Save,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react'
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom'
import { getExamNumber, getSubject, type SubjectId } from '../../lib/subjects'
import { useSubjectPack } from '../../lib/useSubjectPack'
import {
  decodeShareToken,
  defaultVariantName,
  encodeShareToken,
  generateTaskIds,
  shareHash,
  type SavedVariant,
  type VariantMode,
} from '../../lib/variants'
import { useProgress } from '../../stores/progress'
import { useVariants } from '../../stores/variants'
import { plainSnippet } from '../../lib/bank'
import './builder.css'

type OutletContext = { subject: SubjectId }
type BuilderMode = 'full' | 'custom' | 'cart'

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function BuilderPage() {
  const { subject } = useOutletContext<OutletContext>()
  const config = getSubject(subject)
  const navigate = useNavigate()
  const { pack, loading, error } = useSubjectPack(subject)
  const tasks = pack?.tasks ?? []
  const cart = useProgress((state) => state.cart[subject])
  const allVariants = useVariants((state) => state.variants)
  const saveVariant = useVariants((state) => state.saveVariant)
  const deleteVariant = useVariants((state) => state.deleteVariant)
  const startAttempt = useVariants((state) => state.startAttempt)
  const [searchParams, setSearchParams] = useSearchParams()
  const shareToken = searchParams.get('share')
  const shared = useMemo(() => (shareToken ? decodeShareToken(shareToken) : null), [shareToken])

  const [mode, setMode] = useState<BuilderMode>('full')
  const [selected, setSelected] = useState<number[]>(() => config.numbers.map((item) => item.number))
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1)
  const [name, setName] = useState(() => defaultVariantName(subject))
  const [duration, setDuration] = useState(config.durationMinutes)
  const [notice, setNotice] = useState('')
  const [savedId, setSavedId] = useState<string | null>(null)
  const [shareId, setShareId] = useState<string | null>(null)

  const saved = useMemo(
    () => allVariants.filter((variant) => variant.subject === subject).sort((a, b) => b.createdAt - a.createdAt),
    [allVariants, subject],
  )

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  const taskById = useMemo(() => new Map(tasks.map((task) => [task.id, task])), [tasks])
  const effectiveDuration = mode === 'full' && !shared ? config.durationMinutes : duration
  const durationOptions = useMemo(
    () => [...new Set([30, 60, 90, 120, 180, config.durationMinutes])].sort((a, b) => a - b),
    [config.durationMinutes],
  )

  const taskIds = useMemo(() => {
    if (shared) return shared.taskIds.filter((id) => taskById.has(id))
    const buildMode: VariantMode = mode
    return generateTaskIds(subject, tasks, {
      mode: buildMode,
      numbers: mode === 'custom' ? selected : undefined,
      taskIds: mode === 'cart' ? cart : undefined,
      seed,
    })
  }, [shared, taskById, subject, tasks, mode, selected, cart, seed])

  const preview = useMemo(
    () => taskIds.map((id) => taskById.get(id)).filter((task): task is NonNullable<typeof task> => Boolean(task)),
    [taskIds, taskById],
  )

  if (loading) {
    return (
      <div className="container page">
        <div className="builder-skeleton">
          <div className="card builder-skeleton__hero" />
          <div className="builder-layout">
            <div className="card builder-skeleton__main" />
            <div className="card builder-skeleton__side" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !pack) {
    return (
      <div className="container page">
        <div className="card builder-error">
          <h1>Не удалось загрузить конструктор</h1>
          <p>{error ?? 'Пакет контента не найден.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            <RefreshCw size={16} />
            Повторить
          </button>
        </div>
      </div>
    )
  }

  function start(taskList: string[], attemptName: string, minutes: number) {
    if (taskList.length === 0) return
    const attemptId = startAttempt({ subject, name: attemptName.trim() || defaultVariantName(subject), taskIds: taskList, durationMinutes: minutes })
    navigate(`/${subject}/attempt/${attemptId}`)
  }

  function saveCurrent() {
    if (taskIds.length === 0) return
    const variantName = shared ? shared.name || 'Вариант по ссылке' : name.trim() || defaultVariantName(subject)
    const id = saveVariant({
      subject,
      name: variantName,
      taskIds,
      durationMinutes: effectiveDuration,
      mode: shared ? 'shared' : mode,
    })
    setSavedId(id)
    setNotice('Вариант сохранён. Он появился в списке ниже и в тренажёре.')
  }

  function shareUrlFor(variant: Pick<SavedVariant, 'taskIds' | 'name'>): string {
    const token = encodeShareToken({ subject, taskIds: variant.taskIds, name: variant.name })
    return `${window.location.origin}${window.location.pathname}${shareHash(subject, token)}`
  }

  async function copyShare(variant: SavedVariant) {
    setShareId(variant.id)
    const url = shareUrlFor(variant)
    try {
      await navigator.clipboard?.writeText(url)
      setNotice('Ссылка на вариант скопирована.')
    } catch {
      setNotice('Ссылка готова — скопируйте её из поля под вариантом.')
    }
  }

  function clearShared() {
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  function toggleNumber(number: number) {
    setSelected((current) => (current.includes(number) ? current.filter((item) => item !== number) : [...current, number].sort((a, b) => a - b)))
    setSavedId(null)
  }

  const invalidShare = Boolean(shareToken && !shared)
  const foreignShare = Boolean(shared && shared.subject !== subject)

  if (shareToken) {
    return (
      <div className="container page builder">
        <div className="bank-head">
          <div>
            <span className="eyebrow">{config.name} · конструктор</span>
            <h1>Вариант по ссылке</h1>
            <p>Проверьте состав, сохраните себе или начните тренировку прямо сейчас.</p>
          </div>
        </div>

        {invalidShare ? (
          <div className="card builder-state">
            <span className="builder-state__icon builder-state__icon--warn">
              <X size={23} />
            </span>
            <h2>Ссылка повреждена</h2>
            <p>Не удалось прочитать состав варианта. Откройте конструктор и соберите вариант заново.</p>
            <button type="button" className="btn btn--primary" onClick={clearShared}>
              Открыть конструктор
            </button>
          </div>
        ) : foreignShare && shared ? (
          <div className="card builder-state">
            <span className="builder-state__icon">
              <Link2 size={23} />
            </span>
            <h2>Вариант относится к другому предмету</h2>
            <p>Ссылка ведёт к предмету «{getSubject(shared.subject).name}». Откройте её в нужном разделе.</p>
            <Link to={`/${shared.subject}/builder?share=${shareToken}`} className="btn btn--primary">
              Перейти к варианту
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : shared ? (
          <>
            <div className="card builder-shared-head">
              <div>
                <span className="badge badge--acc">Общий доступ</span>
                <h2>{shared.name || 'Вариант без названия'}</h2>
                <p>
                  {preview.length} {preview.length === 1 ? 'задание' : preview.length < 5 ? 'задания' : 'заданий'} ·{' '}
                  {config.name} · {config.examYear}
                </p>
              </div>
              <div className="builder-shared-head__actions">
                <button type="button" className="btn btn--primary" onClick={() => start(taskIds, shared.name || 'Вариант по ссылке', config.durationMinutes)} disabled={preview.length === 0}>
                  <Play size={16} />
                  Начать тренировку
                </button>
                <button type="button" className="btn" onClick={saveCurrent} disabled={preview.length === 0}>
                  <Save size={16} />
                  Сохранить себе
                </button>
                <button type="button" className="btn btn--ghost" onClick={clearShared}>
                  Открыть конструктор
                </button>
              </div>
            </div>
            {notice ? <div className="builder-notice" role="status">{notice}</div> : null}
            <div className="card builder-preview">
              <div className="builder-preview__head">
                <h3>Состав варианта</h3>
                <span className="badge">{preview.length} задач</span>
              </div>
              <ol className="builder-list">
                {preview.map((task) => (
                  <li key={task.id}>
                    <span className="builder-list__num">{task.number}</span>
                    <div>
                      <strong>{task.title}</strong>
                      <p>{plainSnippet(task.statement, 120)}</p>
                    </div>
                    <span className="badge">{(getExamNumber(subject, task.number)?.maxScore ?? 1)} балл.</span>
                  </li>
                ))}
              </ol>
            </div>
          </>
        ) : null}
      </div>
    )
  }

  const partNumbers = [1, 2] as const
  const selectedCount = mode === 'full' ? config.taskCount : mode === 'cart' ? cart.length : selected.length

  return (
    <div className="container page builder">
      <div className="bank-head">
        <div>
          <span className="eyebrow">{config.name} · ЕГЭ {config.examYear}</span>
          <h1>Конструктор вариантов</h1>
          <p>Соберите вариант по официальной структуре, выберите отдельные номера или возьмите задачи из корзины. Затем сохраните его или сразу начните тренировку.</p>
        </div>
        <div className="bank-head__actions">
          <Link to={`/${subject}/trainer`} className="btn">
            <Play size={16} />
            К тренажёру
          </Link>
        </div>
      </div>

      <div className="builder-layout">
        <div className="builder-main">
          <section className="card builder-section" aria-labelledby="builder-mode-title">
            <div className="builder-section__head">
              <div>
                <h2 id="builder-mode-title">1. Способ сборки</h2>
                <p>Полный вариант повторяет структуру экзамена, ручной набор даёт выбрать номера.</p>
              </div>
            </div>
            <div className="builder-modes" role="group" aria-label="Способ сборки варианта">
              {(
                [
                  ['full', 'По структуре ЕГЭ', `Все ${config.taskCount} заданий по номерам экзамена`, LayoutGrid],
                  ['custom', 'Выбрать номера', 'Свой набор заданий из банка предмета', FileText],
                  ['cart', 'Из корзины', cart.length > 0 ? `В корзине ${cart.length} задач` : 'Сначала добавьте задачи из банка', ShoppingCart],
                ] as const
              ).map(([value, title, description, Icon]) => {
                const disabled = value === 'cart' && cart.length === 0
                return (
                  <button
                    key={value}
                    type="button"
                    className={`builder-mode${mode === value ? ' is-active' : ''}`}
                    aria-pressed={mode === value}
                    disabled={disabled}
                    onClick={() => {
                      setMode(value)
                      setSavedId(null)
                    }}
                  >
                    <span className="builder-mode__icon">
                      <Icon size={19} />
                    </span>
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </button>
                )
              })}
            </div>
          </section>

          {mode === 'custom' ? (
            <section className="card builder-section" aria-labelledby="builder-numbers-title">
              <div className="builder-section__head">
                <div>
                  <h2 id="builder-numbers-title">2. Номера заданий</h2>
                  <p>Отмечено {selected.length} из {config.taskCount}. В вариант попадёт по одной задаче выбранного номера.</p>
                </div>
                <div className="builder-section__tools">
                  <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSelected(config.numbers.map((item) => item.number))}>
                    Выбрать все
                  </button>
                  <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSelected([])}>
                    Снять все
                  </button>
                </div>
              </div>
              {partNumbers.map((part) => {
                const numbers = config.numbers.filter((item) => item.part === part)
                return (
                  <div key={part} className="builder-part">
                    <div className="builder-part__label">Часть {part}</div>
                    <div className="builder-numbers">
                      {numbers.map((item) => {
                        const active = selected.includes(item.number)
                        return (
                          <button
                            key={item.number}
                            type="button"
                            className={`builder-number${active ? ' is-active' : ''}`}
                            aria-pressed={active}
                            onClick={() => toggleNumber(item.number)}
                            title={item.title}
                          >
                            <span className="builder-number__num">{item.number}</span>
                            <span className="builder-number__title">{item.shortTitle}</span>
                            <span className="builder-number__check" aria-hidden="true">
                              {active ? <Check size={13} /> : null}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </section>
          ) : null}

          <section className="card builder-section builder-preview" aria-labelledby="builder-preview-title">
            <div className="builder-section__head">
              <div>
                <h2 id="builder-preview-title">{mode === 'custom' && !selected.length ? 'Вариант пуст' : 'Предпросмотр варианта'}</h2>
                <p>
                  {preview.length > 0
                    ? `В варианте ${preview.length} ${preview.length === 1 ? 'задание' : preview.length < 5 ? 'задания' : 'заданий'}. Порядок соответствует номерам экзамена.`
                    : 'Выберите хотя бы один номер или добавьте задачи в корзину.'}
                </p>
              </div>
              {mode !== 'cart' && mode !== 'full' ? (
                <button type="button" className="btn btn--sm" onClick={() => setSeed((value) => value + 1)} disabled={preview.length === 0}>
                  <RefreshCw size={14} />
                  Пересобрать
                </button>
              ) : null}
            </div>
            {preview.length === 0 ? (
              <div className="builder-empty">
                <LayoutGrid size={24} />
                <p>Пока нечего показать. Отметьте номера слева или вернитесь в банк задач.</p>
                <Link to={`/${subject}/tasks`} className="btn btn--sm">
                  Открыть банк задач
                </Link>
              </div>
            ) : (
              <ol className="builder-list">
                {preview.map((task) => (
                  <li key={task.id}>
                    <span className="builder-list__num">{task.number}</span>
                    <div>
                      <strong>{task.title}</strong>
                      <p>{plainSnippet(task.statement, 130)}</p>
                    </div>
                    <div className="builder-list__meta">
                      <span className="badge">{getExamNumber(subject, task.number)?.maxScore ?? 1} балл.</span>
                      <Link to={`/${subject}/task/${task.id}`} className="builder-list__link">
                        Открыть
                      </Link>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="builder-side">
          <section className="card builder-settings" aria-labelledby="builder-settings-title">
            <h2 id="builder-settings-title">Параметры</h2>
            <div className="field">
              <label htmlFor="builder-name" className="field__label">Название варианта</label>
              <input
                id="builder-name"
                className="input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                placeholder="Например, Механика и оптика"
              />
            </div>
            <div className="field">
              <label htmlFor="builder-duration" className="field__label">
                <Clock size={13} /> Время на вариант
              </label>
              <select
                id="builder-duration"
                className="select"
                value={effectiveDuration}
                disabled={mode === 'full'}
                onChange={(event) => setDuration(Number(event.target.value))}
              >
                {durationOptions.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} минут
                  </option>
                ))}
              </select>
              {mode === 'full' ? <small className="builder-settings__hint">Для полного варианта время фиксировано по спецификации: {config.durationMinutes} минут.</small> : null}
            </div>
            <div className="builder-settings__summary">
              <div>
                <span>Заданий</span>
                <strong>{preview.length}</strong>
              </div>
              <div>
                <span>Максимум баллов</span>
                <strong>{preview.reduce((sum, task) => sum + (getExamNumber(subject, task.number)?.maxScore ?? 1), 0)}</strong>
              </div>
              <div>
                <span>Время</span>
                <strong>{effectiveDuration} мин</strong>
              </div>
            </div>
            <button type="button" className="btn btn--primary builder-settings__start" onClick={() => start(taskIds, name, effectiveDuration)} disabled={preview.length === 0}>
              <Play size={16} />
              Начать тренировку
            </button>
            <button type="button" className="btn builder-settings__save" onClick={saveCurrent} disabled={preview.length === 0}>
              <Save size={16} />
              {savedId ? 'Вариант сохранён' : 'Сохранить вариант'}
            </button>
            {selectedCount === 0 && mode === 'custom' ? <p className="builder-settings__error">Выберите хотя бы один номер.</p> : null}
          </section>

          <section className="card builder-saved" aria-labelledby="builder-saved-title">
            <div className="builder-saved__head">
              <h2 id="builder-saved-title">Мои варианты</h2>
              <span className="badge">{saved.length}</span>
            </div>
            {saved.length === 0 ? (
              <p className="builder-saved__empty">Сохранённые варианты появятся здесь. Их можно будет открыть в тренажёре или отправить ссылкой.</p>
            ) : (
              <div className="builder-saved__list">
                {saved.map((variant) => {
                  const isNew = variant.id === savedId
                  const sharedOpen = shareId === variant.id
                  return (
                    <article key={variant.id} className={`builder-saved__item${isNew ? ' is-new' : ''}`}>
                      <div className="builder-saved__row">
                        <div>
                          <strong>{variant.name}</strong>
                          <small>
                            {variant.taskIds.length} задач · {variant.durationMinutes} мин · {formatDate(variant.createdAt)}
                          </small>
                        </div>
                        {isNew ? <span className="badge badge--ok">Новый</span> : null}
                      </div>
                      <div className="builder-saved__actions">
                        <button type="button" className="btn btn--sm btn--primary" onClick={() => start(variant.taskIds, variant.name, variant.durationMinutes)}>
                          <Play size={13} />
                          Начать
                        </button>
                        <button type="button" className="btn btn--sm" onClick={() => copyShare(variant)}>
                          <Link2 size={13} />
                          Ссылка
                        </button>
                        <button type="button" className="btn btn--sm btn--ghost builder-saved__delete" aria-label={`Удалить вариант ${variant.name}`} onClick={() => deleteVariant(variant.id)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                      {sharedOpen ? (
                        <div className="builder-share">
                          <label htmlFor={`share-${variant.id}`} className="sr-only">Ссылка на вариант</label>
                          <input id={`share-${variant.id}`} className="input" readOnly value={shareUrlFor(variant)} onFocus={(event) => event.target.select()} />
                          <Copy size={14} />
                        </div>
                      ) : null}
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        </aside>
      </div>

      {notice ? (
        <div className="builder-toast" role="status">
          <Check size={16} />
          {notice}
        </div>
      ) : null}
    </div>
  )
}
