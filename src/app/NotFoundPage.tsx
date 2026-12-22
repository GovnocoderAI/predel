import { Home } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="container not-found">
      <div>
        <div className="not-found__code" aria-hidden="true">
          404
        </div>
        <h1>Такой страницы нет</h1>
        <p>Возможно, ссылка устарела или в адресе опечатка. Вернись к выбору предмета или открой банк задач.</p>
        <div className="not-found__actions">
          <Link to="/" className="btn btn--primary">
            <Home size={16} />
            На главную
          </Link>
          <Link to="/math/tasks" className="btn">
            Банк задач
          </Link>
        </div>
      </div>
    </div>
  )
}
