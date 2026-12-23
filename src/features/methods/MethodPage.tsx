import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock, Link2, ListChecks, RefreshCw, TriangleAlert } from 'lucide-react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { RichText } from '../../components/RichText'
import { getExamNumber, getSubject, type SubjectId } from '../../lib/subjects'
import { useSubjectPack } from '../../lib/useSubjectPack'
import './methods.css'

type OutletContext = { subject: SubjectId }

export function MethodPage() {
  const { subject } = useOutletContext<OutletContext>()
  const { methodId } = useParams()
  const config = getSubject(subject)
  const { pack, loading, error } = useSubjectPack(subject)

  if (loading) {
    return (
      <div className="container page">
        <div className="methods-skeleton">
          <div className="card methods-skeleton__hero" />
          <div className="card methods-skeleton__card" />
        </div>
      </div>
    )
  }

  if (error || !pack) {
    return (
      <div className="container page">
        <div className="card methods-error">
          <h1>Не удалось открыть метод</h1>
          <p>{error ?? 'Пакет контента не найден.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            <RefreshCw size={16} />
            Повторить
          </button>
        </div>
      </div>
    )
  }

  const method = pack.methods.find((item) => item.id === methodId) ?? null
  if (!method) {
    return (
      <div className="container page">
        <div className="card methods-error">
          <h1>Метод не найден</h1>
          <p>Возможно, ссылка устарела. Все методические материалы собраны в разделе «Методы».</p>
          <Link to={`/${subject}/methods`} className="btn btn--primary">
            <ArrowLeft size={16} />
            К методам
          </Link>
        </div>
      </div>
    )
  }

  const relatedTasks = method.relatedTaskIds
    .map((id) => pack.tasks.find((task) => task.id === id))
    .filter((task): task is NonNullable<typeof task> => Boolean(task))
  const otherMethods = pack.methods.filter((item) => item.id !== method.id).slice(0, 5)

  return (
    <div className="container page method-page">
      <nav className="breadcrumbs" aria-label="Навигационная цепочка">
        <Link to={`/${subject}`}>{config.name}</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/${subject}/methods`}>Методы</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{method.title}</span>
      </nav>

      <header className="method-head">
        <span className="eyebrow">
          <BookOpen size={14} />
          Метод решения · {method.readMinutes} мин
        </span>
        <h1>{method.title}</h1>
        <p>{method.summary}</p>
        <div className="method-head__numbers">
          {method.examNumbers.map((number) => {
            const examNumber = getExamNumber(subject, number)
            return (
              <Link key={number} to={`/${subject}/tasks?number=${number}`} className="badge badge--acc">
                № {number} · {examNumber?.shortTitle ?? 'задание'}
              </Link>
            )
          })}
        </div>
      </header>

      <div className="method-layout">
        <div className="method-main">
          <section className="card method-section" aria-labelledby="method-theory-title">
            <div className="method-section__head">
              <span className="method-section__icon">
                <BookOpen size={18} />
              </span>
              <h2 id="method-theory-title">Теория и идея</h2>
            </div>
            <RichText content={method.theory} />
          </section>

          <section className="card method-section" aria-labelledby="method-algorithm-title">
            <div className="method-section__head">
              <span className="method-section__icon method-section__icon--teal">
                <ListChecks size={18} />
              </span>
              <h2 id="method-algorithm-title">Алгоритм</h2>
            </div>
            <ol className="method-algorithm">
              {method.algorithm.map((step, index) => (
                <li key={`${index}-${step.slice(0, 12)}`}>
                  <span aria-hidden="true">{index + 1}</span>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="card method-section" aria-labelledby="method-example-title">
            <div className="method-section__head">
              <span className="method-section__icon method-section__icon--orange">
                <CheckCircle2 size={18} />
              </span>
              <h2 id="method-example-title">Разобранный пример</h2>
            </div>
            <RichText content={method.example} />
          </section>

          {method.mistakes.length > 0 ? (
            <section className="card method-section" aria-labelledby="method-mistakes-title">
              <div className="method-section__head">
                <span className="method-section__icon method-section__icon--warn">
                  <TriangleAlert size={18} />
                </span>
                <h2 id="method-mistakes-title">Частые ошибки</h2>
              </div>
              <ul className="method-mistakes">
                {method.mistakes.map((mistake) => (
                  <li key={mistake}>{mistake}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="method-side">
          <section className="card method-side__card" aria-labelledby="method-tasks-title">
            <h2 id="method-tasks-title">Задачи для отработки</h2>
            {relatedTasks.length === 0 ? (
              <p className="method-side__empty">Связанные задачи появятся позже.</p>
            ) : (
              <div className="method-tasks">
                {relatedTasks.map((task) => (
                  <Link key={task.id} to={`/${subject}/task/${task.id}`} className="method-task">
                    <span className="method-task__num">{task.number}</span>
                    <div>
                      <strong>{task.title}</strong>
                      <small>{task.topic}</small>
                    </div>
                    <ArrowRight size={15} />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {otherMethods.length > 0 ? (
            <section className="card method-side__card" aria-labelledby="method-other-title">
              <h2 id="method-other-title">Другие методы</h2>
              <div className="method-other">
                {otherMethods.map((item) => (
                  <Link key={item.id} to={`/${subject}/methods/${item.id}`}>
                    <Link2 size={14} />
                    {item.title}
                  </Link>
                ))}
              </div>
              <Link to={`/${subject}/methods`} className="btn btn--sm method-side__all">
                Все методы
              </Link>
            </section>
          ) : null}

          <div className="method-side__hint">
            <Clock size={14} />
            Разбор занимает около {method.readMinutes} минут. После теории перейдите к задачам для отработки.
          </div>
        </aside>
      </div>
    </div>
  )
}
