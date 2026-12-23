import { ArrowRight, BookOpen, Clock, RefreshCw } from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import { getExamNumber, getSubject, type SubjectId } from '../../lib/subjects'
import { useSubjectPack } from '../../lib/useSubjectPack'
import './methods.css'

type OutletContext = { subject: SubjectId }

export function MethodsPage() {
  const { subject } = useOutletContext<OutletContext>()
  const config = getSubject(subject)
  const { pack, loading, error } = useSubjectPack(subject)
  const methods = pack?.methods ?? []
  const sorted = [...methods].sort((a, b) => (a.examNumbers[0] ?? 99) - (b.examNumbers[0] ?? 99) || a.title.localeCompare(b.title, 'ru'))

  if (loading) {
    return (
      <div className="container page">
        <div className="methods-skeleton">
          <div className="card methods-skeleton__hero" />
          <div className="methods-grid">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="card methods-skeleton__card" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error || !pack) {
    return (
      <div className="container page">
        <div className="card methods-error">
          <h1>Не удалось открыть методы</h1>
          <p>{error ?? 'Пакет контента не найден.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            <RefreshCw size={16} />
            Повторить
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="container page methods-page">
      <div className="bank-head">
        <div>
          <span className="eyebrow">{config.name} · методы решения</span>
          <h1>Методы решения</h1>
          <p>
            Не просто ответы, а способы рассуждения: теория, алгоритм, разобранный пример и типичные ошибки. Каждый метод
            привязан к номерам экзамена и задачам банка.
          </p>
        </div>
        <div className="bank-head__actions">
          <Link to={`/${subject}/tasks`} className="btn">
            <BookOpen size={16} />
            Банк задач
          </Link>
        </div>
      </div>

      <div className="methods-grid">
        {sorted.map((method) => (
          <article key={method.id} className="card method-card">
            <div className="method-card__top">
              <span className="method-card__icon">
                <BookOpen size={20} />
              </span>
              <span className="method-card__time">
                <Clock size={13} />
                {method.readMinutes} мин
              </span>
            </div>
            <h2>{method.title}</h2>
            <p>{method.summary}</p>
            <div className="method-card__numbers">
              {method.examNumbers.map((number) => {
                const examNumber = getExamNumber(subject, number)
                return (
                  <span key={number} className="badge" title={examNumber?.title}>
                    № {number} · {examNumber?.shortTitle ?? 'задание'}
                  </span>
                )
              })}
            </div>
            <div className="method-card__footer">
              <span>{method.relatedTaskIds.length} задач для отработки</span>
              <Link to={`/${subject}/methods/${method.id}`} className="btn btn--primary btn--sm">
                Открыть разбор
                <ArrowRight size={14} />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
