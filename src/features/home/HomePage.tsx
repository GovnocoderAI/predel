import type { CSSProperties } from 'react'
import {
  ArrowRight,
  Atom,
  BookOpen,
  Box,
  Check,
  Cpu,
  GraduationCap,
  LayoutGrid,
  Library,
  PenTool,
  Ruler,
  ShieldCheck,
  Sigma,
  Sparkles,
  Target,
  Timer,
  Zap,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { SUBJECT_LIST, formatDuration, type SubjectId } from '../../lib/subjects'
import './home.css'

const subjectIcons: Record<SubjectId, typeof Sigma> = {
  math: Sigma,
  physics: Atom,
  informatics: Cpu,
}

const features = [
  {
    icon: Library,
    title: 'Банк задач',
    text: 'Все номера ЕГЭ с фильтрами по теме, сложности и статусу. Условия, ответы и решения собраны в одном месте.',
    tone: 'purple',
  },
  {
    icon: LayoutGrid,
    title: 'Конструктор вариантов',
    text: 'Собери вариант по структуре экзамена или выбери номера вручную. Замени задачу, сохрани и отправь ссылкой.',
    tone: 'teal',
  },
  {
    icon: Timer,
    title: 'Тренажёр экзамена',
    text: 'Таймер, навигация по заданиям, бланк ответов и разбор результата по каждому номеру.',
    tone: 'orange',
  },
  {
    icon: PenTool,
    title: 'Доски для решений',
    text: 'Карандаш, ластик, линейка, фигуры, формулы и сетка. Рисунок сохраняется прямо в задаче.',
    tone: 'purple',
  },
  {
    icon: Box,
    title: 'Конструктор сечений',
    text: 'Стереометрические тела, сечения по трём точкам, пошаговое построение, доказательство и измерения.',
    tone: 'teal',
  },
  {
    icon: BookOpen,
    title: 'Методы и алгоритмы',
    text: 'Как решать каждый тип: идея, план, разобранный пример и типичные ошибки.',
    tone: 'orange',
  },
]

const steps = [
  {
    number: '01',
    title: 'Выбери тему',
    text: 'Открой нужный номер экзамена и подтему. В банке сразу видно, что уже решено, а что стоит повторить.',
  },
  {
    number: '02',
    title: 'Реши и проверь',
    text: 'Введи ответ и получи мгновенную проверку. Если ошибся — открой пошаговое решение и разбери ход.',
  },
  {
    number: '03',
    title: 'Разберись с методом',
    text: 'Статья по типу задания объясняет алгоритм, ловушки и оформление. Свяжи теорию с конкретной задачей.',
  },
  {
    number: '04',
    title: 'Собери вариант',
    text: 'Составь собственный вариант или запусти полный экзамен с таймером и посмотри результат по темам.',
  },
]

const leans = [
  { icon: Check, text: 'Демоверсии и спецификации ФИПИ 2027' },
  { icon: ShieldCheck, text: 'Прогресс хранится в браузере' },
  { icon: Zap, text: 'Без регистрации и оплаты' },
]

function HeroCube() {
  return (
    <svg viewBox="0 0 260 220" className="hero-cube" role="img" aria-label="Куб с построенным сечением">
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

function BoardPreview() {
  return (
    <svg viewBox="0 0 520 300" className="tool-board-svg" role="img" aria-label="Доска с графиком и силами">
      <defs>
        <pattern id="board-grid" width="26" height="26" patternUnits="userSpaceOnUse">
          <path d="M26 0H0V26" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.12" />
        </pattern>
        <marker id="arrow-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10Z" fill="#1fa987" />
        </marker>
        <marker id="arrow-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10Z" fill="#6c5ce7" />
        </marker>
      </defs>
      <rect width="520" height="300" fill="url(#board-grid)" />
      <path d="M54 238H478M90 262V38" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      <path d="M478 232L486 238L478 244M84 38L90 30L96 38" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      <path d="M128 198C178 154 204 78 262 92C306 103 326 186 382 144C410 122 428 104 452 98" fill="none" stroke="#6c5ce7" strokeWidth="4" strokeLinecap="round" />
      <circle cx="262" cy="92" r="7" fill="#6c5ce7" stroke="#fff" strokeWidth="3" />
      <path d="M262 92L332 58" stroke="#1fa987" strokeWidth="3.5" strokeLinecap="round" markerEnd="url(#arrow-teal)" />
      <path d="M262 92L302 162" stroke="#e4572e" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M262 92L222 52" stroke="#6c5ce7" strokeWidth="3.5" strokeLinecap="round" markerEnd="url(#arrow-purple)" />
      <path d="M291 102L305 144" stroke="#e4572e" strokeWidth="2" strokeDasharray="5 5" opacity="0.7" />
      <path d="M276 104L286 108" stroke="#e4572e" strokeWidth="2" opacity="0.8" />
      <text x="338" y="54" fill="#1fa987" fontSize="15" fontWeight="700" fontFamily="var(--mono)">N</text>
      <text x="306" y="174" fill="#e4572e" fontSize="15" fontWeight="700" fontFamily="var(--mono)">mg</text>
      <text x="190" y="46" fill="#6c5ce7" fontSize="15" fontWeight="700" fontFamily="var(--mono)">F</text>
      <rect x="314" y="206" width="170" height="66" rx="14" fill="var(--pan)" stroke="var(--ln)" strokeWidth="1.5" />
      <text x="332" y="233" fill="var(--ink)" fontSize="15" fontWeight="700" fontFamily="var(--mono)">a = F / m</text>
      <text x="332" y="255" fill="var(--mut)" fontSize="12.5" fontFamily="var(--font)">второй закон Ньютона</text>
      <circle cx="74" cy="64" r="10" fill="var(--acc-2-soft)" stroke="#1fa987" strokeWidth="1.5" />
      <path d="M70 64L73 67L79 60" fill="none" stroke="#1fa987" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function HomePage() {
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

      <section className="section features-section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Возможности</span>
              <h2>Всё для подготовки в одном месте</h2>
            </div>
            <p>Не просто сборник условий: платформа помогает решать, разбирать ошибки и проверять себя в формате экзамена.</p>
          </div>
          <div className="features-grid">
            {features.map(({ icon: Icon, title, text, tone }) => (
              <article key={title} className={`feature-card card feature-card--${tone}`}>
                <span className="feature-card__icon">
                  <Icon size={21} strokeWidth={1.9} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section tools-section">
        <div className="container tools-grid">
          <div className="tools-copy">
            <span className="eyebrow">Инструменты</span>
            <h2>Черти, строй и проверяй прямо в задаче</h2>
            <p className="tools-copy__lead">
              Решение не обязано быть только текстом. Открой доску рядом с условием, нарисуй схему, построй сечение и
              вернись к задаче, когда понадобится.
            </p>
            <ul className="tools-list">
              <li>
                <span className="tools-list__icon">
                  <PenTool size={18} />
                </span>
                <div>
                  <strong>Доска с физикой и геометрией</strong>
                  <p>Карандаш, ластик, линейка с длиной, фигуры, текст, формулы, оси и транспортир.</p>
                </div>
              </li>
              <li>
                <span className="tools-list__icon tools-list__icon--teal">
                  <Box size={18} />
                </span>
                <div>
                  <strong>3D-конструктор сечений</strong>
                  <p>Тела, точки на рёбрах, методы следов и параллельных прямых, доказательство и площадь сечения.</p>
                </div>
              </li>
              <li>
                <span className="tools-list__icon tools-list__icon--orange">
                  <Ruler size={18} />
                </span>
                <div>
                  <strong>Рисунок сохраняется вместе с решением</strong>
                  <p>Доска привязана к задаче или варианту. Экспорт в PNG и JSON, автосохранение в браузере.</p>
                </div>
              </li>
            </ul>
          </div>
          <div className="tool-board card">
            <div className="tool-board__bar">
              <span className="tool-board__dot" />
              <span className="tool-board__dot" />
              <span className="tool-board__dot" />
              <span className="tool-board__title">
                <PenTool size={14} />
                Доска · динамика
              </span>
              <span className="badge badge--ok">
                <Check size={12} />
                Сохранено
              </span>
            </div>
            <div className="tool-board__canvas">
              <BoardPreview />
            </div>
            <div className="tool-board__tools">
              <span className="tool-pill is-active">
                <PenTool size={14} /> Карандаш
              </span>
              <span className="tool-pill">
                <Ruler size={14} /> Линейка
              </span>
              <span className="tool-pill">
                <Box size={14} /> Фигуры
              </span>
              <span className="tool-pill">ƒx Формула</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section steps-section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Процесс</span>
              <h2>От первой задачи до готового варианта</h2>
            </div>
            <p>Короткий цикл подготовки, который повторяется до нужного результата.</p>
          </div>
          <div className="steps-grid">
            {steps.map((step) => (
              <article key={step.number} className="step-card card">
                <span className="step-card__num">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section cta-section">
        <div className="container">
          <div className="cta-panel">
            <div className="cta-panel__copy">
              <span className="eyebrow">Первый шаг</span>
              <h2>Собери пробный вариант и найди слабые темы</h2>
              <p>Таймер, бланк ответов и разбор результата — как на экзамене, только без стресса за итоговый балл.</p>
            </div>
            <div className="cta-panel__actions">
              <Link to="/math/tasks" className="btn btn--primary btn--lg">
                <Library size={18} />
                Открыть банк задач
              </Link>
              <Link to="/math/builder" className="btn btn--lg cta-panel__ghost">
                <LayoutGrid size={18} />
                Конструктор вариантов
              </Link>
            </div>
            <div className="cta-panel__decor" aria-hidden="true">
              <GraduationCap size={150} strokeWidth={1} />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
