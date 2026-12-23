import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Check,
  LayoutGrid,
  ListFilter,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import {
  collectTags,
  difficultyLabel,
  filterTasks,
  hasActiveFilters,
  parseFilters,
  plainSnippet,
  serializeFilters,
  type BankFilters,
  type SortKey,
  type StatusFilter,
} from '../../lib/bank'
import { useSubjectPack } from '../../lib/useSubjectPack'
import { getExamNumber, getSubject, type SubjectId } from '../../lib/subjects'
import { useProgress } from '../../stores/progress'
import './bank.css'

type OutletContext = { subject: SubjectId }

const PAGE_SIZE = 12

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'unsolved', label: 'Не решены' },
  { value: 'solved', label: 'Решены' },
  { value: 'errors', label: 'С ошибками' },
]

const sortOptions: { value: SortKey; label: string }[] = [
  { value: 'number', label: 'По номеру задания' },
  { value: 'difficulty-asc', label: 'Сначала простые' },
  { value: 'difficulty-desc', label: 'Сначала сложные' },
  { value: 'title', label: 'По названию' },
]

export function TaskBankPage() {
  const { subject } = useOutletContext<OutletContext>()
  const config = getSubject(subject)
  const { pack, loading, error } = useSubjectPack(subject)
  const progress = useProgress((state) => state.tasks)
  const cart = useProgress((state) => state.cart[subject])
  const toggleCart = useProgress((state) => state.toggleCart)
  const [searchParams, setSearchParams] = useSearchParams()
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const filters = useMemo(() => parseFilters(searchParams), [searchParams])
  const tasks = pack?.tasks ?? []
  const tags = useMemo(() => collectTags(tasks), [tasks])

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [searchParams])

  const numberCounts = useMemo(() => {
    const counts = new Map<number, number>()
    for (const task of tasks) counts.set(task.number, (counts.get(task.number) ?? 0) + 1)
    return counts
  }, [tasks])

  const filtered = useMemo(() => filterTasks(tasks, filters, progress), [tasks, filters, progress])
  const visible = filtered.slice(0, visibleCount)
  const active = hasActiveFilters(filters)
  const activeCount = [
    filters.query.trim() ? 1 : 0,
    filters.number !== null ? 1 : 0,
    filters.difficulty !== null ? 1 : 0,
    filters.status !== 'all' ? 1 : 0,
    filters.tag ? 1 : 0,
  ].reduce((sum, value) => sum + value, 0)

  function update(partial: Partial<BankFilters>) {
    setSearchParams(serializeFilters({ ...filters, ...partial }), { replace: true })
  }

  function reset() {
    setSearchParams(new URLSearchParams(), { replace: true })
    setFiltersOpen(false)
  }

  const parts = [1, 2] as const

  if (loading) {
    return (
      <div className="container page">
        <div className="bank-head">
          <div>
            <span className="eyebrow">Банк задач</span>
            <h1>Загрузка заданий…</h1>
          </div>
        </div>
        <div className="bank-layout">
          <div className="card bank-skeleton bank-skeleton--side" />
          <div className="bank-list">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="card bank-skeleton bank-skeleton--card" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error || !pack) {
    return (
      <div className="container page">
        <div className="card bank-error">
          <h1>Не удалось открыть банк задач</h1>
          <p>{error ?? 'Пакет контента не найден.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            <RotateCcw size={16} />
            Повторить загрузку
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="container page bank">
      <div className="bank-head">
        <div>
          <span className="eyebrow">
            {config.name} · ЕГЭ {config.examYear}
          </span>
          <h1>Банк задач</h1>
          <p>
            {tasks.length} задач по структуре экзамена. Фильтруй по номеру, сложности и статусу, решай с автопроверкой и
            собирай собственный вариант.
          </p>
        </div>
        <div className="bank-head__actions">
          <button
            type="button"
            className="btn bank-filters-toggle"
            onClick={() => setFiltersOpen((value) => !value)}
            aria-expanded={filtersOpen}
            aria-controls="bank-filters"
          >
            <SlidersHorizontal size={16} />
            Фильтры
            {activeCount > 0 ? <span className="bank-count">{activeCount}</span> : null}
          </button>
          <Link to={`/${subject}/builder`} className="btn btn--primary">
            <LayoutGrid size={16} />
            В варианте: {cart.length}
          </Link>
        </div>
      </div>

      <div className="bank-layout">
        <aside id="bank-filters" className={`bank-filters card${filtersOpen ? ' is-open' : ''}`} aria-label="Фильтры задач">
          <div className="bank-search">
            <Search size={17} aria-hidden="true" />
            <label htmlFor="bank-search-input" className="sr-only">
              Поиск по задачам
            </label>
            <input
              id="bank-search-input"
              type="search"
              value={filters.query}
              onChange={(event) => update({ query: event.target.value })}
              placeholder="Поиск по условию и теме"
              autoComplete="off"
            />
            {filters.query ? (
              <button type="button" aria-label="Очистить поиск" onClick={() => update({ query: '' })}>
                <X size={15} />
              </button>
            ) : null}
          </div>

          <div className="bank-filter-group">
            <div className="bank-filter-title">Номер задания</div>
            <button
              type="button"
              className={`bank-number${filters.number === null ? ' is-active' : ''}`}
              onClick={() => update({ number: null })}
            >
              <span className="bank-number__num bank-number__num--all">Все</span>
              <span className="bank-number__title">Все номера</span>
              <span className="bank-number__count">{tasks.length}</span>
            </button>
            {parts.map((part) => {
              const numbers = config.numbers.filter((item) => item.part === part)
              if (numbers.length === 0) return null
              return (
                <div key={part} className="bank-part">
                  <div className="bank-part__label">Часть {part}</div>
                  {numbers.map((item) => {
                    const count = numberCounts.get(item.number) ?? 0
                    const selected = filters.number === item.number
                    return (
                      <button
                        key={item.number}
                        type="button"
                        className={`bank-number${selected ? ' is-active' : ''}`}
                        onClick={() => update({ number: selected ? null : item.number })}
                        disabled={count === 0}
                        title={count === 0 ? 'Задачи появятся после загрузки банка' : item.title}
                      >
                        <span className="bank-number__num">{item.number}</span>
                        <span className="bank-number__title">{item.shortTitle}</span>
                        <span className="bank-number__count">{count}</span>
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>

          <div className="bank-filter-group">
            <div className="bank-filter-title">Сложность</div>
            <div className="bank-chips">
              {([1, 2, 3] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  className={`chip${filters.difficulty === level ? ' is-active' : ''}`}
                  aria-pressed={filters.difficulty === level}
                  onClick={() => update({ difficulty: filters.difficulty === level ? null : level })}
                >
                  {difficultyLabel(level)}
                </button>
              ))}
            </div>
          </div>

          <div className="bank-filter-group">
            <div className="bank-filter-title">Статус</div>
            <div className="bank-chips">
              {statusOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`chip${filters.status === option.value ? ' is-active' : ''}`}
                  aria-pressed={filters.status === option.value}
                  onClick={() => update({ status: option.value })}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {tags.length > 0 ? (
            <div className="bank-filter-group">
              <div className="bank-filter-title">Тема</div>
              <label htmlFor="bank-tag" className="sr-only">
                Тема задачи
              </label>
              <select
                id="bank-tag"
                className="select"
                value={filters.tag ?? ''}
                onChange={(event) => update({ tag: event.target.value || null })}
              >
                <option value="">Все темы</option>
                {tags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {active ? (
            <button type="button" className="btn btn--ghost bank-reset" onClick={reset}>
              <RotateCcw size={15} />
              Сбросить фильтры
            </button>
          ) : null}
        </aside>

        <div className="bank-results">
          <div className="bank-toolbar card">
            <div className="bank-toolbar__count" aria-live="polite">
              <ListFilter size={16} />
              Найдено <strong>{filtered.length}</strong> из {tasks.length}
            </div>
            <div className="bank-toolbar__sort">
              <label htmlFor="bank-sort">Сортировка</label>
              <select
                id="bank-sort"
                className="select"
                value={filters.sort}
                onChange={(event) => update({ sort: event.target.value as SortKey })}
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="card bank-empty">
              <span className="bank-empty__icon">
                <Search size={24} />
              </span>
              <h2>Ничего не нашлось</h2>
              <p>Попробуй изменить запрос или сбросить часть фильтров. В банке {tasks.length} задач.</p>
              <button type="button" className="btn btn--primary" onClick={reset}>
                <RotateCcw size={16} />
                Сбросить фильтры
              </button>
            </div>
          ) : (
            <>
              <div className="bank-list">
                {visible.map((task) => {
                  const state = progress[task.id]
                  const inCart = cart.includes(task.id)
                  return (
                    <article key={task.id} className={`bank-card card${state?.solved ? ' is-solved' : ''}`}>
                      <div className="bank-card__num" aria-hidden="true">
                        {task.number}
                      </div>
                      <div className="bank-card__body">
                        <div className="bank-card__meta">
                          <span className="bank-card__topic">
                            Задание {task.number} · {task.topic}
                          </span>
                          <span className="badge">{task.difficulty === 1 ? 'Базовый' : task.difficulty === 2 ? 'Повышенный' : 'Высокий'}</span>
                          {task.answer.kind === 'detailed' ? <span className="badge badge--acc">Развёрнутый ответ</span> : null}
                          {state?.solved ? (
                            <span className="badge badge--ok">
                              <Check size={12} />
                              Решено
                            </span>
                          ) : state?.lastStatus === 'incorrect' ? (
                            <span className="badge badge--warn">
                              <X size={12} />
                              Была ошибка
                            </span>
                          ) : state?.lastStatus === 'self' || state?.lastStatus === 'manual' ? (
                            <span className="badge badge--acc">Проверено по критериям</span>
                          ) : null}
                        </div>
                        <h2 className="bank-card__title">
                          <Link to={`/${subject}/task/${task.id}`}>{task.title}</Link>
                        </h2>
                        <p className="bank-card__snippet">{plainSnippet(task.statement, 180)}</p>
                        {task.tags.length > 0 ? (
                          <div className="bank-card__tags">
                            {task.tags.slice(0, 4).map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                className="tag"
                                onClick={() => update({ tag: filters.tag === tag ? null : tag })}
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        ) : null}
                        <div className="bank-card__source">
                          <span>{task.source.label}</span>
                          <span>·</span>
                          <span>
                            {getExamNumber(subject, task.number)?.maxScore ?? 1}{' '}
                            {(getExamNumber(subject, task.number)?.maxScore ?? 1) === 1 ? 'балл' : 'балла'}
                          </span>
                        </div>
                      </div>
                      <div className="bank-card__actions">
                        <Link to={`/${subject}/task/${task.id}`} className="btn btn--primary btn--sm">
                          <Play size={14} />
                          Решать
                        </Link>
                        <button
                          type="button"
                          className={`btn btn--sm${inCart ? ' btn--soft' : ''}`}
                          onClick={() => toggleCart(subject, task.id)}
                          aria-pressed={inCart}
                        >
                          {inCart ? <Check size={14} /> : <Plus size={14} />}
                          {inCart ? 'В варианте' : 'В вариант'}
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
              {visible.length < filtered.length ? (
                <div className="bank-more">
                  <button type="button" className="btn btn--lg" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
                    Показать ещё {Math.min(PAGE_SIZE, filtered.length - visible.length)}
                    <ArrowRight size={16} />
                  </button>
                  <span>
                    Показано {visible.length} из {filtered.length}
                  </span>
                </div>
              ) : (
                <div className="bank-end">
                  <span>Показаны все {filtered.length} задач</span>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="sr-only" aria-live="polite">
        {cart.length > 0 ? `В варианте ${cart.length} задач` : ''}
      </div>
    </div>
  )
}
