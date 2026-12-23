import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, ArrowLeft, Box, Download, ExternalLink, RefreshCw } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import type { Task } from '../../content/schema'
import { loadSubjectPack } from '../../lib/content'
import { getSectionPreset, type SectionPreset } from '../../lib/sections'
import type { SubjectId } from '../../lib/subjects'
import { useSettings } from '../../stores/settings'
import './sections.css'

const engineBase = `${import.meta.env.BASE_URL}sections/engine.html`

function subjectFromTaskId(taskId: string): SubjectId | null {
  if (taskId.startsWith('math-')) return 'math'
  if (taskId.startsWith('phys-')) return 'physics'
  if (taskId.startsWith('inf-')) return 'informatics'
  return null
}

export function SectionPage() {
  const [searchParams] = useSearchParams()
  const taskId = searchParams.get('task')
  const theme = useSettings((state) => state.theme)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const [task, setTask] = useState<Task | null>(null)
  const [preset, setPreset] = useState<SectionPreset | null>(null)
  const [taskState, setTaskState] = useState<'idle' | 'loading' | 'ready' | 'missing'>('idle')
  const [engineReady, setEngineReady] = useState(false)
  const [notice, setNotice] = useState('')
  const [pendingSnapshot, setPendingSnapshot] = useState(false)

  const standaloneUrl = useMemo(() => `${engineBase}?theme=${theme}`, [theme])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    let alive = true
    if (!taskId) {
      setTask(null)
      setPreset(null)
      setTaskState('idle')
      return
    }
    const subject = subjectFromTaskId(taskId)
    if (!subject) {
      setTask(null)
      setPreset(null)
      setTaskState('missing')
      return
    }
    setTaskState('loading')
    loadSubjectPack(subject)
      .then((pack) => {
        if (!alive) return
        const found = pack.tasks.find((item) => item.id === taskId) ?? null
        setTask(found)
        setPreset(getSectionPreset(found))
        setTaskState(found ? 'ready' : 'missing')
      })
      .catch(() => {
        if (!alive) return
        setTask(null)
        setPreset(null)
        setTaskState('missing')
      })
    return () => {
      alive = false
    }
  }, [taskId])

  function postToEngine(message: Record<string, unknown>) {
    iframeRef.current?.contentWindow?.postMessage(message, '*')
  }

  useEffect(() => {
    if (!engineReady) return
    postToEngine({ type: 'predel:theme', theme })
  }, [engineReady, theme])

  useEffect(() => {
    if (!engineReady || !preset) return
    postToEngine({ type: 'predel:preset', preset })
  }, [engineReady, preset])

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) return
      const data = event.data as { type?: string; id?: string; dataUrl?: string; message?: string } | null
      if (!data || typeof data !== 'object') return
      if (data.type === 'predel:ready') {
        setEngineReady(true)
        return
      }
      if (data.type === 'predel:preset-applied') {
        return
      }
      if (data.type === 'predel:snapshot-result' && data.dataUrl) {
        const anchor = document.createElement('a')
        anchor.href = data.dataUrl
        anchor.download = `sechenie-${task?.id ?? 'demo'}.png`
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        setPendingSnapshot(false)
        setNotice('Снимок сечения сохранён в PNG.')
        return
      }
      if (data.type === 'predel:error') {
        setPendingSnapshot(false)
        setNotice(data.message || 'Движок сечений сообщил об ошибке.')
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [task])

  function requestSnapshot() {
    if (!engineReady || pendingSnapshot) return
    const id = String(Date.now())
    setPendingSnapshot(true)
    postToEngine({ type: 'predel:snapshot', id })
    window.setTimeout(() => setPendingSnapshot(false), 5000)
  }

  const subject = task ? subjectFromTaskId(task.id) : null

  return (
    <div className="container page sections-page">
      <div className="sections-head">
        <div>
          <span className="eyebrow">3D-конструктор</span>
          <h1>Сечения многогранников</h1>
          <p>
            Движок построения сечений перенесён из проекта «Стереометрия»: тела, точки на рёбрах, методы следов и
            параллельных прямых, пошаговое доказательство и измерения.
          </p>
        </div>
        <div className="sections-actions">
          <button type="button" className="btn btn--primary" onClick={requestSnapshot} disabled={!engineReady || pendingSnapshot}>
            {pendingSnapshot ? <RefreshCw size={16} /> : <Download size={16} />}
            {pendingSnapshot ? 'Готовим PNG…' : 'Скачать PNG'}
          </button>
          <a className="btn" href={standaloneUrl} target="_blank" rel="noreferrer">
            <ExternalLink size={16} />
            Открыть отдельно
          </a>
          {task && subject ? (
            <Link to={`/${subject}/task/${task.id}`} className="btn">
              <ArrowLeft size={16} />
              К задаче
            </Link>
          ) : null}
        </div>
      </div>

      {taskState === 'ready' && task ? (
        <div className="card sections-task">
          <span className="sections-task__icon">
            <Box size={21} />
          </span>
          <div className="sections-task__body">
            <span className="eyebrow">Задача №{task.number}</span>
            <h2>{task.title}</h2>
            <p>
              {preset
                ? 'Заготовка задачи загружена: тело построено, секущая плоскость задана, сечение и доказательство показаны.'
                : 'Для этой задачи нет готового пресета — движок откроется в свободном режиме, а вы сможете собрать сечение вручную.'}
            </p>
          </div>
        </div>
      ) : null}

      {taskState === 'missing' || taskState === 'loading' ? (
        <div className="card sections-task">
          <span className="sections-task__icon">
            <AlertCircle size={21} />
          </span>
          <div className="sections-task__body">
            <h2>{taskState === 'loading' ? 'Загружаем задачу…' : 'Задача не найдена'}</h2>
            <p>Движок всё равно доступен: ниже можно построить сечение в свободном режиме.</p>
          </div>
        </div>
      ) : null}

      <div className="sections-frame-wrap card">
        <iframe
          ref={iframeRef}
          title="Конструктор сечений многогранников"
          src={`${engineBase}?embed=1`}
          className="sections-frame"
          onLoad={() => setEngineReady(true)}
        />
      </div>

      {notice ? (
        <div className="sections-toast" role="status">
          {notice}
        </div>
      ) : null}
    </div>
  )
}
