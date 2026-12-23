import { useEffect, useState } from 'react'
import { ArrowRight, Clock, PenTool, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { createBoard, listBoards, putBoard, removeBoard, type BoardRecord } from '../../lib/boards'
import { makeId } from '../../lib/variants'
import './boards.css'

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function BoardsPage() {
  const navigate = useNavigate()
  const [boards, setBoards] = useState<BoardRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function reload() {
    setLoading(true)
    setError('')
    try {
      setBoards(await listBoards())
    } catch {
      setError('Не удалось открыть хранилище досок. Проверьте настройки браузера.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
  }, [])

  async function createNew() {
    const id = makeId('board')
    const board = createBoard(id, 'Новая доска')
    try {
      await putBoard(board)
      navigate(`/boards/${id}`)
    } catch {
      setError('Не удалось создать доску: хранилище браузера недоступно.')
    }
  }

  async function erase(id: string) {
    try {
      await removeBoard(id)
      setBoards((current) => current.filter((board) => board.id !== id))
      setDeletingId(null)
    } catch {
      setError('Не удалось удалить доску.')
    }
  }

  return (
    <div className="container page boards-page">
      <div className="bank-head">
        <div>
          <span className="eyebrow">Инструменты</span>
          <h1>Доски</h1>
          <p>Личные доски для черновиков и доски, привязанные к задачам. Всё сохраняется в браузере, рисунок можно выгрузить в PNG или JSON.</p>
        </div>
        <div className="bank-head__actions">
          <button type="button" className="btn btn--primary" onClick={createNew}>
            <Plus size={16} />
            Новая доска
          </button>
        </div>
      </div>

      {error ? (
        <div className="card boards-error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn--sm" onClick={() => void reload()}>
            <RefreshCw size={14} />
            Повторить
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="boards-grid" aria-label="Загрузка досок">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="card boards-skeleton" />
          ))}
        </div>
      ) : boards.length === 0 ? (
        <div className="card boards-empty">
          <span className="boards-empty__icon">
            <PenTool size={26} />
          </span>
          <h2>Досок пока нет</h2>
          <p>
            Создайте первую доску или откройте любую задачу и нажмите «Открыть доску» — чертёж сохранится вместе с задачей.
          </p>
          <div className="boards-empty__actions">
            <button type="button" className="btn btn--primary" onClick={createNew}>
              <Plus size={16} />
              Создать доску
            </button>
            <Link to="/math/tasks" className="btn">
              Открыть банк задач
            </Link>
          </div>
        </div>
      ) : (
        <div className="boards-grid">
          {boards.map((board) => {
            const taskId = board.sourceTaskId ?? (board.id.startsWith('task-') ? board.id.slice(5) : undefined)
            const isTaskBoard = Boolean(taskId)
            return (
              <article key={board.id} className="card board-card">
                <div className="board-card__preview" aria-hidden="true">
                  <span className="board-card__dots" />
                  <PenTool size={26} />
                  <span>{board.elements.length} элем.</span>
                </div>
                <div className="board-card__body">
                  <div className="board-card__badges">
                    {isTaskBoard ? <span className="badge badge--acc">Доска к задаче</span> : <span className="badge">Личная доска</span>}
                    {board.background === 'plain' ? <span className="badge">Без сетки</span> : <span className="badge">Сетка</span>}
                  </div>
                  <h2>{board.title}</h2>
                  <p>
                    <Clock size={13} />
                    {formatDate(board.updatedAt)}
                  </p>
                  <div className="board-card__actions">
                    <Link to={`/boards/${board.id}`} className="btn btn--primary btn--sm">
                      Открыть
                      <ArrowRight size={14} />
                    </Link>
                    {isTaskBoard ? (
                      <Link to={`/${taskId!.split('-')[0] === 'math' ? 'math' : taskId!.startsWith('phys') ? 'physics' : 'informatics'}/task/${taskId}`} className="btn btn--sm">
                        К задаче
                      </Link>
                    ) : null}
                    {deletingId === board.id ? (
                      <span className="board-card__confirm">
                        <button type="button" className="btn btn--danger btn--sm" onClick={() => void erase(board.id)}>
                          Удалить
                        </button>
                        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDeletingId(null)}>
                          Отмена
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm board-card__delete"
                        aria-label={`Удалить доску ${board.title}`}
                        onClick={() => setDeletingId(board.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
