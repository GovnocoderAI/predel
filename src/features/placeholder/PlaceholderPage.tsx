import { ArrowLeft, Home, Layers } from 'lucide-react'
import { Link } from 'react-router-dom'

type PlaceholderPageProps = {
  eyebrow?: string
  title: string
  description: string
  backTo?: string
  backLabel?: string
}

export function PlaceholderPage({
  eyebrow = 'Следующий шаг',
  title,
  description,
  backTo = '/',
  backLabel = 'На главную',
}: PlaceholderPageProps) {
  return (
    <div className="container placeholder">
      <div className="card placeholder__card">
        <span className="placeholder__icon">
          <Layers size={26} />
        </span>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
        <div className="placeholder__actions">
          <Link to={backTo} className="btn btn--primary">
            <ArrowLeft size={16} />
            {backLabel}
          </Link>
          <Link to="/" className="btn">
            <Home size={16} />
            Главная
          </Link>
        </div>
      </div>
    </div>
  )
}
