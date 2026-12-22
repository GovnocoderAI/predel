import { Component, type ErrorInfo, type ReactNode } from 'react'
import { RefreshCw, Home } from 'lucide-react'

type Props = { children: ReactNode }
type State = { hasError: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Ошибка приложения', error, info)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="error-screen">
        <div className="card error-screen__card">
          <span className="eyebrow">Сбой интерфейса</span>
          <h1>Что-то пошло не так</h1>
          <p className="muted">
            Страница не смогла отрисоваться. Данные прогресса и досок сохранены локально и не потеряны.
          </p>
          <div className="error-screen__actions">
            <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
              <RefreshCw size={16} />
              Перезагрузить
            </button>
            <a className="btn" href="#/">
              <Home size={16} />
              На главную
            </a>
          </div>
        </div>
      </div>
    )
  }
}
