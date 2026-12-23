import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import {
  AlertCircle,
  Check,
  Download,
  Info,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  Waves,
} from 'lucide-react'
import { applyImportedData, exportAppData, parseImportedData } from '../../lib/dataTransfer'
import { THEMES, useSettings, type ThemeId } from '../../stores/settings'
import { useProgress } from '../../stores/progress'
import { useVariants } from '../../stores/variants'
import './settings.css'

const themeCards: { id: ThemeId; title: string; description: string; Icon: typeof Sun; colors: string[] }[] = [
  { id: 'light', title: 'Светлая', description: 'Мягкий светлый фон и фиолетовый акцент', Icon: Sun, colors: ['#eef0f6', '#ffffff', '#5a49d4'] },
  { id: 'dark', title: 'Тёмная', description: 'Глубокий графит для вечерних занятий', Icon: Moon, colors: ['#12141c', '#1b1e29', '#9d90f7'] },
  { id: 'blue', title: 'Синяя', description: 'Ночная синева в стиле движка сечений', Icon: Waves, colors: ['#0b1630', '#122043', '#9d90f7'] },
]

function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function SettingsPage() {
  const theme = useSettings((state) => state.theme)
  const setTheme = useSettings((state) => state.setTheme)
  const tasks = useProgress((state) => state.tasks)
  const variants = useVariants((state) => state.variants)
  const attempts = useVariants((state) => state.attempts)
  const [notice, setNotice] = useState('')
  const [confirmReset, setConfirmReset] = useState<'progress' | 'variants' | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const taskCount = useMemo(() => Object.keys(tasks).length, [tasks])

  function exportData() {
    const data = exportAppData()
    const stamp = new Date().toISOString().slice(0, 10)
    downloadJson(data, `predel-backup-${stamp}.json`)
    setNotice('Резервная копия сохранена в JSON.')
  }

  async function importData(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const raw = JSON.parse(await file.text()) as unknown
      const parsed = parseImportedData(raw)
      if (!parsed) {
        setNotice('Не удалось импортировать файл: это не резервная копия «Предела».')
        return
      }
      applyImportedData(parsed)
      setNotice('Данные загружены: прогресс, варианты и настройки восстановлены.')
    } catch {
      setNotice('Файл повреждён: не удалось прочитать JSON.')
    }
  }

  function resetProgress() {
    useProgress.getState().resetProgress()
    setConfirmReset(null)
    setNotice('Прогресс решения задач и корзина очищены.')
  }

  function resetVariants() {
    useVariants.setState({ variants: [], attempts: [], activeAttemptId: null })
    setConfirmReset(null)
    setNotice('Сохранённые варианты и история попыток очищены.')
  }

  return (
    <div className="container page settings-page">
      <div className="bank-head">
        <div>
          <span className="eyebrow">Настройки</span>
          <h1>Настройки и данные</h1>
          <p>Оформление, резервная копия прогресса и управление локальными данными. Всё хранится в этом браузере и никуда не отправляется.</p>
        </div>
      </div>

      {notice ? (
        <div className="settings-notice" role="status">
          <Check size={16} />
          {notice}
        </div>
      ) : null}

      <section className="card settings-section" aria-labelledby="settings-theme-title">
        <div className="settings-section__head">
          <div>
            <span className="eyebrow">Оформление</span>
            <h2 id="settings-theme-title">Тема интерфейса</h2>
            <p>Палитра взята из движка сечений: светлая, тёмная и ночная синяя. Выбор сохраняется между визитами.</p>
          </div>
        </div>
        <div className="settings-themes" role="group" aria-label="Тема интерфейса">
          {themeCards.map(({ id, title, description, Icon, colors }) => {
            const active = theme === id
            return (
              <button
                key={id}
                type="button"
                className={`settings-theme${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => {
                  setTheme(id)
                  setNotice(`Включена тема «${title}».`)
                }}
              >
                <span className="settings-theme__preview" aria-hidden="true">
                  {colors.map((color) => (
                    <i key={color} style={{ background: color }} />
                  ))}
                </span>
                <span className="settings-theme__title">
                  <Icon size={17} />
                  {title}
                  {active ? <Check size={15} /> : null}
                </span>
                <small>{description}</small>
              </button>
            )
          })}
        </div>
        <div className="settings-hint">
          <ShieldCheck size={15} />
          Доступны темы: {THEMES.map((item) => themeCards.find((card) => card.id === item)?.title).join(', ')}.
        </div>
      </section>

      <div className="settings-grid">
        <section className="card settings-section" aria-labelledby="settings-data-title">
          <div className="settings-section__head">
            <div>
              <span className="eyebrow">Данные</span>
              <h2 id="settings-data-title">Резервная копия</h2>
              <p>Экспорт включает прогресс задач, корзину, сохранённые варианты, попытки и выбранную тему. Доски хранятся отдельно в IndexedDB и в файл не входят.</p>
            </div>
          </div>
          <div className="settings-summary">
            <div>
              <span>Задач с прогрессом</span>
              <strong>{taskCount}</strong>
            </div>
            <div>
              <span>Сохранённых вариантов</span>
              <strong>{variants.length}</strong>
            </div>
            <div>
              <span>Попыток</span>
              <strong>{attempts.length}</strong>
            </div>
          </div>
          <div className="settings-actions">
            <button type="button" className="btn btn--primary" onClick={exportData}>
              <Download size={16} />
              Скачать резервную копию
            </button>
            <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
              <Upload size={16} />
              Загрузить из файла
            </button>
            <input ref={fileInputRef} type="file" accept=".json,application/json" className="sr-only" onChange={(event) => void importData(event)} aria-label="Файл резервной копии" />
          </div>
        </section>

        <section className="card settings-section" aria-labelledby="settings-reset-title">
          <div className="settings-section__head">
            <div>
              <span className="eyebrow">Очистка</span>
              <h2 id="settings-reset-title">Сброс данных</h2>
              <p>Действия необратимы. Перед сбросом прогресса лучше скачать резервную копию.</p>
            </div>
          </div>
          <div className="settings-reset">
            <div className="settings-reset__row">
              <div>
                <strong>Прогресс решения задач</strong>
                <small>Отметки «решено», попытки в банке, оценки развёрнутых ответов и корзина.</small>
              </div>
              {confirmReset === 'progress' ? (
                <span className="settings-reset__confirm">
                  <button type="button" className="btn btn--danger btn--sm" onClick={resetProgress}>
                    Точно сбросить
                  </button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(null)}>
                    Отмена
                  </button>
                </span>
              ) : (
                <button type="button" className="btn btn--sm" onClick={() => setConfirmReset('progress')}>
                  <Trash2 size={14} />
                  Сбросить
                </button>
              )}
            </div>
            <div className="settings-reset__row">
              <div>
                <strong>Варианты и история попыток</strong>
                <small>Сохранённые в конструкторе варианты и все попытки в тренажёре.</small>
              </div>
              {confirmReset === 'variants' ? (
                <span className="settings-reset__confirm">
                  <button type="button" className="btn btn--danger btn--sm" onClick={resetVariants}>
                    Точно сбросить
                  </button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(null)}>
                    Отмена
                  </button>
                </span>
              ) : (
                <button type="button" className="btn btn--sm" onClick={() => setConfirmReset('variants')}>
                  <Trash2 size={14} />
                  Сбросить
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      <section className="card settings-about" aria-labelledby="settings-about-title">
        <span className="settings-about__icon">
          <Info size={22} />
        </span>
        <div>
          <span className="eyebrow">О проекте</span>
          <h2 id="settings-about-title">Предел · версия 1.0.0</h2>
          <p>
            Платформа подготовки к ЕГЭ по профильной математике, физике и информатике: 72 задачи в формате ЕГЭ 2027 года с
            решениями, 17 методов, конструктор вариантов, экзаменационный тренажёр, доски и 3D-конструктор сечений.
            Работает без регистрации и сервера, поэтому прогресс и рисунки остаются в вашем браузере.
          </p>
          <div className="settings-about__links">
            <span className="badge badge--ok">
              <ShieldCheck size={12} />
              Без аналитики и трекеров
            </span>
            <span className="badge">GitHub Pages</span>
            <span className="badge">ЕГЭ 2027</span>
          </div>
        </div>
      </section>

      <div className="settings-warning">
        <AlertCircle size={15} />
        Очистка данных браузера или переход в режим инкогнито сбрасывает локальный прогресс. Для переноса используйте экспорт и импорт.
      </div>
    </div>
  )
}
