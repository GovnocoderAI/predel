import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowRight,
  Atom,
  BookOpen,
  Check,
  Cpu,
  LayoutGrid,
  PenTool,
  ShieldCheck,
  Sigma,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { SUBJECT_LIST, formatDuration, type SubjectId } from '../../lib/subjects'
import './home.css'

const HomeBelowFold = lazy(() => import('./HomeBelowFold'))

const subjectIcons: Record<SubjectId, typeof Sigma> = {
  math: Sigma,
  physics: Atom,
  informatics: Cpu,
}

const leans = [
  { icon: Check, text: '╨Ф╨╡╨╝╨╛╨▓╨╡╤А╤Б╨╕╨╕ ╨╕ ╤Б╨┐╨╡╤Ж╨╕╤Д╨╕╨║╨░╤Ж╨╕╨╕ ╨д╨Ш╨Я╨Ш 2027' },
  { icon: ShieldCheck, text: '╨Я╤А╨╛╨│╤А╨╡╤Б╤Б ╤Е╤А╨░╨╜╨╕╤В╤Б╤П ╨▓ ╨▒╤А╨░╤Г╨╖╨╡╤А╨╡' },
  { icon: Zap, text: '╨С╨╡╨╖ ╤А╨╡╨│╨╕╤Б╤В╤А╨░╤Ж╨╕╨╕ ╨╕ ╨╛╨┐╨╗╨░╤В╤Л' },
]

function HeroCube() {
  return (
    <svg viewBox="0 0 260 220" className="hero-cube" role="img" aria-label="╨Ъ╤Г╨▒ ╤Б ╨┐╨╛╤Б╤В╤А╨╛╨╡╨╜╨╜╤Л╨╝ ╤Б╨╡╤З╨╡╨╜╨╕╨╡╨╝">
      <defs>
        <linearGradient id="cube-face" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6c5ce7" stopOpacity="0.18" />
          <stop offset="1" stopColor="#39d0a7" stopOpacity="0.14" />
        </linearGradient>
        <linearGradient id="cube-section" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e4572e" stopOpacity="0.6" />
          <stop offset="1" stopColor="#f5a25d" stopOpacity="0.45" />
        </linearGradient>
      </defs>
      <ellipse cx="130" cy="196" rx="78" ry="12" fill="currentColor" opacity="0.08" />
      <path d="M48 70L130 28L212 70L130 112Z" fill="url(#cube-face)" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M48 70V158L130 200V112Z" fill="url(#cube-face)" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M130 112L212 70V158L130 200Z" fill="url(#cube-face)" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M48 70L130 112L212 70M130 112V200" stroke="currentColor" strokeWidth="1.4" opacity="0.32" strokeDasharray="4 5" />
      <path d="M89 91L171 49L212 70L130 112Z" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.25" />
      <path d="M75 96L157 46L191 86L109 136Z" fill="url(#cube-section)" stroke="#e4572e" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="75" cy="96" r="4.5" fill="#e4572e" />
      <circle cx="157" cy="46" r="4.5" fill="#e4572e" />
      <circle cx="191" cy="86" r="4.5" fill="#e4572e" />
      <circle cx="109" cy="136" r="4.5" fill="#e4572e" />
      <text x="58" y="91" className="hero-cube__label">M</text>
      <text x="160" y="40" className="hero-cube__label">N</text>
      <text x="197" y="82" className="hero-cube__label">K</text>
      <text x="106" y="153" className="hero-cube__label">P</text>
      <text x="20" y="66" className="hero-cube__vertex">A</text>
      <text x="130" y="22" className="hero-cube__vertex">B</text>
      <text x="218" y="68" className="hero-cube__vertex">C</text>
      <text x="30" y="170" className="hero-cube__vertex">D</text>
    </svg>
  )
}

export function HomePage() {
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const [showBelow, setShowBelow] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    if (showBelow) return
    const target = sentinelRef.current
    if (!target || typeof IntersectionObserver === 'undefined') {
      setShowBelow(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShowBelow(true)
          observer.disconnect()
        }
      },
      { rootMargin: '700px 0px' },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [showBelow])
  return (
    <div className="home">
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__copy">
            <span className="eyebrow">
              <Sparkles size={14} />
              ЕГЭ 2027 · три предмета
            </span>
            <h1>
              Подготовка к ЕГЭ <span className="hero__accent">без хаоса</span> и случайных задач
            </h1>
            <p className="hero__lead">
              Банк задач по всем номерам, конструктор вариантов, экзаменационный тренажёр и доски для решений.
              Профильная математика, физика и информатика — в одном пространстве.
            </p>
            <div className="hero__actions">
              <a href="#subjects" className="btn btn--primary btn--lg">
                Выбрать предмет
                <ArrowRight size={18} />
              </a>
              <Link to="/math/builder" className="btn btn--lg">
                <LayoutGrid size={17} />
                Собрать вариант
              </Link>
            </div>
            <div className="hero__stats">
              <div>
                <strong>72</strong>
                <span>задачи в формате ЕГЭ</span>
              </div>
              <div>
                <strong>3</strong>
                <span>предмета</span>
              </div>
              <div>
                <strong>235</strong>
                <span>минут на экзамен</span>
              </div>
              <div>
                <strong>0 ₽</strong>
                <span>без регистрации</span>
              </div>
            </div>
            <div className="hero__leans">
              {leans.map(({ icon: Icon, text }) => (
                <span key={text}>
                  <Icon size={15} />
                  {text}
                </span>
              ))}
            </div>
          </div>

          <div className="hero__stage" aria-hidden="true">
            <div className="hero__glow" />
            <div className="hero-task card">
              <div className="hero-task__head">
                <span className="hero-task__num">№ 14</span>
                <span className="badge badge--acc">Стереометрия</span>
                <span className="badge">Часть 2</span>
              </div>
              <p className="hero-task__text">
                В кубе <em>ABCDA₁B₁C₁D₁</em> ребро равно 2. Через середины рёбер <em>AB</em>, <em>BC</em> и <em>CC₁</em>{' '}
                проведено сечение. Найдите его площадь.
              </p>
              <div className="hero-task__figure">
                <HeroCube />
              </div>
              <div className="hero-task__foot">
                <span>
                  <Check size={16} /> Сечение построено
                </span>
                <span className="hero-task__answer">Ответ: 3√3</span>
              </div>
            </div>

            <div className="hero-float hero-float--one card">
              <span className="hero-float__icon">
                <Target size={18} />
              </span>
              <div>
                <strong>Сегодня</strong>
                <small>7 решённых задач</small>
              </div>
            </div>
            <div className="hero-float hero-float--two card">
              <span className="hero-float__icon hero-float__icon--teal">
                <BookOpen size={18} />
              </span>
              <div>
                <strong>Метод</strong>
                <small>Сечения: следы и параллельность</small>
              </div>
            </div>
            <div className="hero-float hero-float--three card">
              <span className="hero-float__icon hero-float__icon--orange">
                <PenTool size={18} />
              </span>
              <div>
                <strong>Доска</strong>
                <small>Чертёж сохранится в задаче</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section subjects-section" id="subjects">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Направления</span>
              <h2>Выбери свой экзамен</h2>
            </div>
            <p>Каждый предмет устроен по официальной структуре ЕГЭ 2027: номера, части, баллы и время.</p>
          </div>
          <div className="subjects-grid">
            {SUBJECT_LIST.map((subject) => {
              const Icon = subjectIcons[subject.id]
              return (
                <article
                  key={subject.id}
                  className="subject-card card"
                  style={
                    {
                      '--subject-color': subject.color,
                      '--subject-soft': subject.colorSoft,
                      '--subject-gradient': subject.gradient,
                    } as CSSProperties
                  }
                >
                  <div className="subject-card__top">
                    <span className="subject-card__icon">
                      <Icon size={25} strokeWidth={1.9} />
                    </span>
                    <span className="badge">{subject.profile}</span>
                  </div>
                  <h3>{subject.name}</h3>
                  <p className="subject-card__tagline">{subject.tagline}</p>
                  <p className="subject-card__desc">{subject.description}</p>
                  <div className="subject-card__meta">
                    <span>
                      <strong>{subject.taskCount}</strong> заданий
                    </span>
                    <span>
                      <strong>{subject.maxPrimary}</strong> первичных
                    </span>
                    <span>
                      <strong>{formatDuration(subject.durationMinutes)}</strong>
                    </span>
                  </div>
                  <div className="subject-card__actions">
                    <Link to={`/${subject.id}`} className="btn btn--primary">
                      Открыть предмет
                      <ArrowRight size={16} />
                    </Link>
                    <Link to={`/${subject.id}/tasks`} className="btn btn--ghost">
                      Банк задач
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {showBelow ? (
        <Suspense fallback={<div className="home-below-fallback" aria-hidden="true" />}>
          <HomeBelowFold />
        </Suspense>
      ) : (
        <div ref={sentinelRef} className="home-sentinel" aria-hidden="true" />
      )}
    </div>
  )
}
