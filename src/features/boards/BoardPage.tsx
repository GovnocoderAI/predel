import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Circle,
  Download,
  Eraser,
  FileJson,
  Grid3X3,
  LayoutGrid,
  Minus,
  Pencil,
  Plus,
  Redo2,
  Ruler,
  Save,
  Sigma,
  Square,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { RichText } from '../../components/RichText'
import { loadSubjectPack } from '../../lib/content'
import type { Task } from '../../content/schema'
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  createBoard,
  distance,
  formatCm,
  getBoard,
  hitTest,
  newElementId,
  parseImportedBoard,
  putBoard,
  rulerLengthCm,
  type BoardElement,
  type BoardRecord,
  type BoardTool,
  type Point,
  type TextElement,
} from '../../lib/boards'
import type { SubjectId } from '../../lib/subjects'
import './boards.css'

const PAPER = '#fbfcff'
const GRID = '#e3e7f2'
const GRID_AXIS = '#aeb7d0'

const COLORS = [
  { value: '#232640', label: 'Тёмный' },
  { value: '#5a49d4', label: 'Фиолетовый' },
  { value: '#12876b', label: 'Зелёный' },
  { value: '#b83a16', label: 'Оранжевый' },
  { value: '#2563eb', label: 'Синий' },
  { value: '#b91c8b', label: 'Розовый' },
]

const tools: { id: BoardTool; label: string; Icon: typeof Pencil }[] = [
  { id: 'pencil', label: 'Карандаш', Icon: Pencil },
  { id: 'eraser', label: 'Ластик', Icon: Eraser },
  { id: 'line', label: 'Прямая', Icon: Minus },
  { id: 'ruler', label: 'Линейка', Icon: Ruler },
  { id: 'rect', label: 'Прямоугольник', Icon: Square },
  { id: 'ellipse', label: 'Эллипс', Icon: Circle },
  { id: 'arrow', label: 'Стрелка', Icon: ArrowUpRight },
  { id: 'text', label: 'Текст', Icon: Type },
  { id: 'formula', label: 'Формула', Icon: Sigma },
  { id: 'axes', label: 'Оси', Icon: Plus },
]

type View = { cssW: number; cssH: number; scale: number; offsetX: number; offsetY: number }
type SaveStatus = 'saved' | 'saving' | 'error'

function computeView(canvas: HTMLCanvasElement): View {
  const cssW = Math.max(1, canvas.clientWidth)
  const cssH = Math.max(1, canvas.clientHeight)
  const scale = Math.min(cssW / BOARD_WIDTH, cssH / BOARD_HEIGHT)
  return {
    cssW,
    cssH,
    scale,
    offsetX: (cssW - BOARD_WIDTH * scale) / 2,
    offsetY: (cssH - BOARD_HEIGHT * scale) / 2,
  }
}

function toDoc(canvas: HTMLCanvasElement, clientX: number, clientY: number): Point {
  const rect = canvas.getBoundingClientRect()
  const view = computeView(canvas)
  const x = (clientX - rect.left - view.offsetX) / view.scale
  const y = (clientY - rect.top - view.offsetY) / view.scale
  return {
    x: Math.max(0, Math.min(BOARD_WIDTH, x)),
    y: Math.max(0, Math.min(BOARD_HEIGHT, y)),
  }
}

function drawArrowHead(ctx: CanvasRenderingContext2D, from: Point, to: Point, color: string, size: number) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  const head = Math.max(14, size * 3.2)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(to.x, to.y)
  ctx.lineTo(to.x - head * Math.cos(angle - Math.PI / 7), to.y - head * Math.sin(angle - Math.PI / 7))
  ctx.lineTo(to.x - head * Math.cos(angle + Math.PI / 7), to.y - head * Math.sin(angle + Math.PI / 7))
  ctx.closePath()
  ctx.fill()
}

function drawRuler(ctx: CanvasRenderingContext2D, element: Extract<BoardElement, { type: 'ruler' }>) {
  const { a, b, color, size } = element
  const angle = Math.atan2(b.y - a.y, b.x - a.x)
  const px = -Math.sin(angle)
  const py = Math.cos(angle)
  const tick = 11
  ctx.strokeStyle = color
  ctx.lineWidth = size
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.stroke()
  for (const point of [a, b]) {
    ctx.beginPath()
    ctx.moveTo(point.x - px * tick, point.y - py * tick)
    ctx.lineTo(point.x + px * tick, point.y + py * tick)
    ctx.stroke()
  }
  const label = formatCm(rulerLengthCm(a, b))
  ctx.font = '600 16px ui-sans-serif, system-ui, sans-serif'
  const textWidth = ctx.measureText(label).width
  const midX = (a.x + b.x) / 2 - px * 20
  const midY = (a.y + b.y) / 2 - py * 20
  ctx.fillStyle = PAPER
  ctx.fillRect(midX - textWidth / 2 - 8, midY - 14, textWidth + 16, 26)
  ctx.strokeStyle = GRID
  ctx.lineWidth = 1
  ctx.strokeRect(midX - textWidth / 2 - 8, midY - 14, textWidth + 16, 26)
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, midX, midY)
  ctx.textAlign = 'start'
  ctx.textBaseline = 'alphabetic'
}

function drawElement(ctx: CanvasRenderingContext2D, element: BoardElement) {
  if (element.type === 'stroke') {
    ctx.strokeStyle = element.color
    ctx.fillStyle = element.color
    ctx.lineWidth = element.size
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (element.points.length === 1) {
      const point = element.points[0]!
      ctx.beginPath()
      ctx.arc(point.x, point.y, element.size / 2, 0, Math.PI * 2)
      ctx.fill()
      return
    }
    ctx.beginPath()
    element.points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y)
      else ctx.lineTo(point.x, point.y)
    })
    ctx.stroke()
    return
  }

  if (element.type === 'line' || element.type === 'arrow' || element.type === 'ruler') {
    if (element.type === 'ruler') {
      drawRuler(ctx, element)
      return
    }
    ctx.strokeStyle = element.color
    ctx.lineWidth = element.size
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(element.a.x, element.a.y)
    ctx.lineTo(element.b.x, element.b.y)
    ctx.stroke()
    if (element.type === 'arrow') drawArrowHead(ctx, element.a, element.b, element.color, element.size)
    return
  }

  if (element.type === 'rect') {
    ctx.strokeStyle = element.color
    ctx.lineWidth = element.size
    ctx.lineJoin = 'round'
    ctx.strokeRect(element.x, element.y, element.w, element.h)
    return
  }

  if (element.type === 'ellipse') {
    ctx.strokeStyle = element.color
    ctx.lineWidth = element.size
    ctx.beginPath()
    ctx.ellipse(element.cx, element.cy, Math.max(1, element.rx), Math.max(1, element.ry), 0, 0, Math.PI * 2)
    ctx.stroke()
    return
  }

  if (element.type === 'text' || element.type === 'formula') {
    ctx.fillStyle = element.color
    ctx.textBaseline = 'top'
    ctx.textAlign = 'start'
    ctx.font =
      element.type === 'formula'
        ? `italic ${element.size}px Georgia, 'Times New Roman', serif`
        : `${element.size}px ui-sans-serif, system-ui, sans-serif`
    const lines = element.text.split('\n')
    lines.forEach((line, index) => {
      ctx.fillText(line, element.x, element.y + index * element.size * 1.3)
    })
    return
  }

  if (element.type === 'axes') {
    const { x, y, color } = element
    const halfW = 190
    const halfH = 125
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineWidth = 2.2
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(x - halfW, y)
    ctx.lineTo(x + halfW, y)
    ctx.moveTo(x, y + halfH)
    ctx.lineTo(x, y - halfH)
    ctx.stroke()
    drawArrowHead(ctx, { x: x + halfW - 12, y }, { x: x + halfW, y }, color, 4)
    drawArrowHead(ctx, { x, y: y - halfH + 12 }, { x, y: y - halfH }, color, 4)
    ctx.font = 'italic 600 19px Georgia, serif'
    ctx.fillText('x', x + halfW - 19, y + 24)
    ctx.fillText('y', x + 9, y - halfH + 16)
    ctx.lineWidth = 1.4
    ctx.globalAlpha = 0.5
    for (let step = 1; step * 40 < halfW; step += 1) {
      for (const sign of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(x + sign * step * 40, y - 4)
        ctx.lineTo(x + sign * step * 40, y + 4)
        ctx.stroke()
      }
    }
    for (let step = 1; step * 40 < halfH; step += 1) {
      for (const sign of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(x - 4, y + sign * step * 40)
        ctx.lineTo(x + 4, y + sign * step * 40)
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
  }
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  elements: BoardElement[],
  draft: BoardElement | null,
  background: 'grid' | 'plain',
) {
  const view = computeView(canvas)
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const width = Math.max(1, Math.round(view.cssW * dpr))
  const height = Math.max(1, Math.round(view.cssH * dpr))
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, dpr * view.offsetX, dpr * view.offsetY)
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT)
  if (background === 'grid') {
    ctx.strokeStyle = GRID
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = 0; x <= BOARD_WIDTH; x += 40) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, BOARD_HEIGHT)
    }
    for (let y = 0; y <= BOARD_HEIGHT; y += 40) {
      ctx.moveTo(0, y)
      ctx.lineTo(BOARD_WIDTH, y)
    }
    ctx.stroke()
    ctx.strokeStyle = GRID_AXIS
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(0, BOARD_HEIGHT / 2)
    ctx.lineTo(BOARD_WIDTH, BOARD_HEIGHT / 2)
    ctx.moveTo(BOARD_WIDTH / 2, 0)
    ctx.lineTo(BOARD_WIDTH / 2, BOARD_HEIGHT)
    ctx.stroke()
  }
  for (const element of elements) drawElement(ctx, element)
  if (draft) {
    ctx.save()
    ctx.globalAlpha = 0.92
    drawElement(ctx, draft)
    ctx.restore()
  }
}

function buildShape(tool: BoardTool, start: Point, current: Point, color: string, size: number, id: string): BoardElement | null {
  if (tool === 'line' || tool === 'arrow' || tool === 'ruler') {
    return { id, type: tool, a: start, b: current, color, size }
  }
  if (tool === 'rect') {
    return {
      id,
      type: 'rect',
      x: Math.min(start.x, current.x),
      y: Math.min(start.y, current.y),
      w: Math.abs(current.x - start.x),
      h: Math.abs(current.y - start.y),
      color,
      size,
    }
  }
  if (tool === 'ellipse') {
    return {
      id,
      type: 'ellipse',
      cx: (start.x + current.x) / 2,
      cy: (start.y + current.y) / 2,
      rx: Math.abs(current.x - start.x) / 2,
      ry: Math.abs(current.y - start.y) / 2,
      color,
      size,
    }
  }
  return null
}

function isDraftValid(draft: BoardElement): boolean {
  if (draft.type === 'stroke') return draft.points.length >= 2
  if (draft.type === 'line' || draft.type === 'arrow' || draft.type === 'ruler') return distance(draft.a, draft.b) > 6
  if (draft.type === 'rect') return draft.w > 6 && draft.h > 6
  if (draft.type === 'ellipse') return draft.rx > 4 && draft.ry > 4
  return false
}

function safeFileName(title: string): string {
  const cleaned = title.trim().replace(/[^\wа-яА-ЯёЁ -]+/g, '').replace(/\s+/g, ' ').slice(0, 48)
  return cleaned || 'доска'
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function sourceSubject(taskId: string | undefined): SubjectId | null {
  if (!taskId) return null
  if (taskId.startsWith('math-')) return 'math'
  if (taskId.startsWith('phys-')) return 'physics'
  if (taskId.startsWith('inf-')) return 'informatics'
  return null
}

export function BoardPage() {
  const { boardId = '' } = useParams()
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [title, setTitle] = useState('Доска')
  const [background, setBackground] = useState<'grid' | 'plain'>('grid')
  const [elements, setElements] = useState<BoardElement[]>([])
  const [draft, setDraft] = useState<BoardElement | null>(null)
  const [tool, setTool] = useState<BoardTool>('pencil')
  const [color, setColor] = useState(COLORS[0]!.value)
  const [size, setSize] = useState(4)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [sourceTask, setSourceTask] = useState<Task | null>(null)
  const [textDialog, setTextDialog] = useState<{ tool: 'text' | 'formula'; x: number; y: number; value: string } | null>(null)
  const [notice, setNotice] = useState('')
  const [tick, setTick] = useState(0)
  const [historyTick, setHistoryTick] = useState(0)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const elementsRef = useRef(elements)
  elementsRef.current = elements
  const draftRef = useRef(draft)
  draftRef.current = draft
  const createdAtRef = useRef(Date.now())
  const sourceTaskIdRef = useRef<string | undefined>(undefined)
  const pastRef = useRef<BoardElement[][]>([])
  const futureRef = useRef<BoardElement[][]>([])
  const drawingRef = useRef<{ tool: BoardTool; start: Point; id: string; pointerId: number } | null>(null)
  const eraserSnapshotRef = useRef<BoardElement[] | null>(null)
  const eraserChangedRef = useRef(false)

  const sourceTaskId = useMemo(() => (boardId.startsWith('task-') ? boardId.slice(5) : undefined), [boardId])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2800)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    let alive = true
    setLoaded(false)
    setLoadError('')
    async function load() {
      try {
        const existing = await getBoard(boardId)
        const subject = sourceSubject(sourceTaskId)
        let task: Task | null = null
        if (sourceTaskId && subject) {
          try {
            const pack = await loadSubjectPack(subject)
            task = pack.tasks.find((item) => item.id === sourceTaskId) ?? null
          } catch {
            task = null
          }
        }
        let record: BoardRecord
        if (existing) {
          record = existing
        } else {
          const initialTitle = task ? `Доска · ${task.title}` : boardId.startsWith('task-') ? 'Доска к задаче' : 'Новая доска'
          record = createBoard(boardId, initialTitle, sourceTaskId)
          await putBoard(record)
        }
        if (!alive) return
        createdAtRef.current = record.createdAt
        sourceTaskIdRef.current = record.sourceTaskId ?? sourceTaskId
        setTitle(record.title)
        setBackground(record.background === 'plain' ? 'plain' : 'grid')
        setElements(record.elements)
        setSourceTask(task)
        pastRef.current = []
        futureRef.current = []
        setHistoryTick((value) => value + 1)
        setSaveStatus('saved')
        setLoaded(true)
      } catch {
        if (alive) setLoadError('Не удалось открыть доску. Хранилище браузера может быть недоступно.')
      }
    }
    void load()
    return () => {
      alive = false
    }
  }, [boardId, sourceTaskId])

  useEffect(() => {
    if (!loaded) return
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    if (!canvas || !parent) return
    const observer = new ResizeObserver(() => setTick((value) => value + 1))
    observer.observe(parent)
    return () => observer.disconnect()
  }, [loaded])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !loaded) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawBoard(ctx, canvas, elements, draft, background)
  }, [elements, draft, background, loaded, tick])

  useEffect(() => {
    if (!loaded || !boardId) return
    setSaveStatus('saving')
    const timer = window.setTimeout(async () => {
      try {
        await putBoard({
          id: boardId,
          title: title.trim() || 'Без названия',
          sourceTaskId: sourceTaskIdRef.current,
          createdAt: createdAtRef.current,
          updatedAt: Date.now(),
          background,
          elements,
        })
        setSaveStatus('saved')
      } catch {
        setSaveStatus('error')
      }
    }, 420)
    return () => window.clearTimeout(timer)
  }, [elements, background, title, loaded, boardId])

  const commit = useCallback((next: BoardElement[]) => {
    pastRef.current = [...pastRef.current.slice(-49), elementsRef.current]
    futureRef.current = []
    setElements(next)
    setHistoryTick((value) => value + 1)
  }, [])

  const undo = useCallback(() => {
    const previous = pastRef.current.pop()
    if (!previous) return
    futureRef.current.push(elementsRef.current)
    setElements(previous)
    setHistoryTick((value) => value + 1)
  }, [])

  const redo = useCallback(() => {
    const next = futureRef.current.pop()
    if (!next) return
    pastRef.current.push(elementsRef.current)
    setElements(next)
    setHistoryTick((value) => value + 1)
  }, [])

  function eraseAt(point: Point) {
    setElements((current) => {
      const hit = hitTest(current, point, 14)
      if (!hit) return current
      eraserChangedRef.current = true
      return current.filter((element) => element.id !== hit.id)
    })
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas || (event.pointerType === 'mouse' && event.button !== 0)) return
    event.preventDefault()
    const point = toDoc(canvas, event.clientX, event.clientY)
    if (tool === 'text' || tool === 'formula') {
      setTextDialog({ tool, x: point.x, y: point.y, value: '' })
      return
    }
    if (tool === 'axes') {
      commit([...elementsRef.current, { id: newElementId(), type: 'axes', x: point.x, y: point.y, color }])
      return
    }
    canvas.setPointerCapture(event.pointerId)
    if (tool === 'eraser') {
      eraserSnapshotRef.current = elementsRef.current
      eraserChangedRef.current = false
      drawingRef.current = { tool, start: point, id: '', pointerId: event.pointerId }
      eraseAt(point)
      return
    }
    const id = newElementId()
    drawingRef.current = { tool, start: point, id, pointerId: event.pointerId }
    if (tool === 'pencil') {
      setDraft({ id, type: 'stroke', points: [point], color, size })
    } else {
      const shape = buildShape(tool, point, point, color, size, id)
      if (shape) setDraft(shape)
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    const drawing = drawingRef.current
    if (!canvas || !drawing || drawing.pointerId !== event.pointerId) return
    event.preventDefault()
    const point = toDoc(canvas, event.clientX, event.clientY)
    if (drawing.tool === 'eraser') {
      eraseAt(point)
      return
    }
    if (drawing.tool === 'pencil') {
      setDraft((current) => {
        if (!current || current.type !== 'stroke') return current
        const last = current.points[current.points.length - 1]
        if (last && distance(last, point) < 1.4) return current
        return { ...current, points: [...current.points, point] }
      })
      return
    }
    const shape = buildShape(drawing.tool, drawing.start, point, color, size, drawing.id)
    if (shape) setDraft(shape)
  }

  function finishStroke(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    const drawing = drawingRef.current
    if (!canvas || !drawing || drawing.pointerId !== event.pointerId) return
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    drawingRef.current = null
    if (drawing.tool === 'eraser') {
      if (eraserChangedRef.current && eraserSnapshotRef.current) {
        pastRef.current = [...pastRef.current.slice(-49), eraserSnapshotRef.current]
        futureRef.current = []
        setHistoryTick((value) => value + 1)
      }
      eraserSnapshotRef.current = null
      eraserChangedRef.current = false
      return
    }
    const currentDraft = draftRef.current
    if (currentDraft && isDraftValid(currentDraft)) {
      commit([...elementsRef.current, currentDraft])
    }
    setDraft(null)
  }

  function cancelStroke(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (canvas?.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    drawingRef.current = null
    eraserSnapshotRef.current = null
    eraserChangedRef.current = false
    setDraft(null)
  }

  function addText(event: FormEvent) {
    event.preventDefault()
    if (!textDialog) return
    const value = textDialog.value.trim()
    if (value) {
      const element: TextElement = {
        id: newElementId(),
        type: textDialog.tool,
        x: textDialog.x,
        y: textDialog.y,
        text: value,
        color,
        size: textDialog.tool === 'formula' ? 32 : 27,
      }
      commit([...elementsRef.current, element])
    }
    setTextDialog(null)
  }

  function clearBoard() {
    if (elementsRef.current.length === 0) return
    commit([])
    setNotice('Доска очищена. Действие можно отменить кнопкой «Отменить».')
  }

  function exportPng() {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        setNotice('Не удалось сохранить PNG.')
        return
      }
      downloadBlob(blob, `${safeFileName(title)}.png`)
      setNotice('PNG сохранён.')
    }, 'image/png')
  }

  function currentRecord(): BoardRecord {
    return {
      id: boardId,
      title: title.trim() || 'Без названия',
      sourceTaskId: sourceTaskIdRef.current,
      createdAt: createdAtRef.current,
      updatedAt: Date.now(),
      background,
      elements: elementsRef.current,
    }
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(currentRecord(), null, 2)], { type: 'application/json' })
    downloadBlob(blob, `${safeFileName(title)}.json`)
    setNotice('Файл доски сохранён.')
  }

  async function importJson(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const raw = JSON.parse(await file.text()) as unknown
      const imported = parseImportedBoard(raw, currentRecord())
      if (!imported) {
        setNotice('Не удалось прочитать файл доски.')
        return
      }
      commit(imported.elements)
      setBackground(imported.background)
      if (imported.title) setTitle(imported.title)
      setNotice('Доска загружена из файла.')
    } catch {
      setNotice('Файл повреждён: это не JSON доски.')
    }
  }

  function buildCurrentRecordTitle() {
    if (!title.trim()) return 'Доска'
    return title
  }

  if (loadError) {
    return (
      <div className="container page">
        <div className="card board-error">
          <span className="board-error__icon">
            <X size={24} />
          </span>
          <h1>Не удалось открыть доску</h1>
          <p>{loadError}</p>
          <div className="board-error__actions">
            <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
              Повторить
            </button>
            <Link to="/boards" className="btn">
              <ArrowLeft size={15} />
              К списку досок
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!loaded) {
    return (
      <div className="container page">
        <div className="card board-error">
          <Save size={23} />
          <h1>Открываем доску…</h1>
        </div>
      </div>
    )
  }

  const canUndo = pastRef.current.length > 0
  const canRedo = futureRef.current.length > 0
  void historyTick

  return (
    <div className="container page board-page">
      <h1 className="sr-only">Рабочая доска: {buildCurrentRecordTitle()}</h1>
      <div className="board-top card">
        <div className="board-top__row">
          <Link to="/boards" className="btn btn--ghost btn--sm board-back">
            <ArrowLeft size={15} />
            Доски
          </Link>
          <label htmlFor="board-title" className="sr-only">Название доски</label>
          <input
            id="board-title"
            className="input board-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={80}
            placeholder="Название доски"
          />
          <span className={`board-save board-save--${saveStatus}`} role="status">
            {saveStatus === 'saving' ? 'Сохранение…' : saveStatus === 'error' ? 'Не удалось сохранить' : 'Сохранено'}
          </span>
          <div className="board-actions">
            <button type="button" className="icon-btn" onClick={undo} disabled={!canUndo} aria-label="Отменить действие" title="Отменить (Ctrl+Z)">
              <Undo2 size={17} />
            </button>
            <button type="button" className="icon-btn" onClick={redo} disabled={!canRedo} aria-label="Повторить действие" title="Повторить (Ctrl+Y)">
              <Redo2 size={17} />
            </button>
            <button type="button" className="icon-btn" onClick={() => setBackground((value) => (value === 'grid' ? 'plain' : 'grid'))} aria-label={background === 'grid' ? 'Скрыть сетку' : 'Показать сетку'} title={background === 'grid' ? 'Скрыть сетку' : 'Показать сетку'} aria-pressed={background === 'grid'}>
              {background === 'grid' ? <Grid3X3 size={17} /> : <LayoutGrid size={17} />}
            </button>
            <button type="button" className="icon-btn" onClick={exportPng} aria-label="Скачать PNG" title="Скачать PNG">
              <Download size={17} />
            </button>
            <button type="button" className="icon-btn" onClick={exportJson} aria-label="Сохранить JSON" title="Сохранить JSON">
              <FileJson size={17} />
            </button>
            <button type="button" className="icon-btn" onClick={() => fileInputRef.current?.click()} aria-label="Загрузить JSON" title="Загрузить JSON">
              <Upload size={17} />
            </button>
            <button type="button" className="icon-btn board-clear" onClick={clearBoard} disabled={elements.length === 0} aria-label="Очистить доску" title="Очистить доску">
              <Trash2 size={17} />
            </button>
          </div>
          <input ref={fileInputRef} type="file" accept=".json,application/json" className="sr-only" onChange={(event) => void importJson(event)} aria-label="Файл доски JSON" />
        </div>

        <div className="board-tools-row">
          <div className="board-tools" role="toolbar" aria-label="Инструменты рисования">
            {tools.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={`board-tool${tool === id ? ' is-active' : ''}`}
                aria-pressed={tool === id}
                onClick={() => setTool(id)}
                title={label}
              >
                <Icon size={16} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="board-options">
            <div className="board-colors" role="group" aria-label="Цвет">
              {COLORS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`board-color${color === item.value ? ' is-active' : ''}`}
                  style={{ background: item.value }}
                  aria-label={`Цвет: ${item.label}`}
                  aria-pressed={color === item.value}
                  title={item.label}
                  onClick={() => setColor(item.value)}
                >
                  {color === item.value ? <Check size={12} /> : null}
                </button>
              ))}
              <label className="board-color board-color--custom" title="Свой цвет">
                <input type="color" value={color} onChange={(event) => setColor(event.target.value)} aria-label="Свой цвет" />
              </label>
            </div>
            <label className="board-size">
              <span>Толщина</span>
              <input type="range" min={1} max={14} value={size} onChange={(event) => setSize(Number(event.target.value))} aria-label="Толщина линии" />
              <strong>{size}</strong>
            </label>
          </div>
        </div>
      </div>

      <div className={`board-layout${sourceTask ? '' : ' board-layout--single'}`}>
        <div className="board-stage card">
          <canvas
            ref={canvasRef}
            className={`board-canvas board-canvas--${tool}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={cancelStroke}
            aria-label="Холст доски для рисования"
          >
            Ваш браузер не поддерживает Canvas.
          </canvas>
          <div className="board-stage__hint">
            {tool === 'eraser'
              ? 'Ластик удаляет элемент целиком: проведите по фигуре или штриху.'
              : tool === 'ruler'
                ? 'Линейка показывает длину отрезка в сантиметрах.'
                : tool === 'text' || tool === 'formula'
                  ? 'Нажмите на нужное место холста, чтобы добавить надпись.'
                  : tool === 'axes'
                    ? 'Нажмите на холст, чтобы поставить начало координат.'
                    : 'Рисуйте мышью, пальцем или стилусом. Автосохранение включено.'}
          </div>
        </div>

        <aside className="board-side">
          {sourceTask ? (
            <section className="card board-source" aria-labelledby="board-source-title">
              <span className="eyebrow">Задача к доске</span>
              <h2 id="board-source-title">{sourceTask.title}</h2>
              <p className="board-source__meta">
                Задание {sourceTask.number} · {sourceTask.topic}
              </p>
              <RichText content={sourceTask.statement} className="board-source__text" />
              <div className="board-source__actions">
                <Link to={`/${sourceSubject(sourceTask.id) === 'math' ? 'math' : sourceTask.subject === 'physics' ? 'physics' : 'informatics'}/task/${sourceTask.id}`} className="btn btn--sm">
                  Открыть задачу
                  <ArrowRight size={14} />
                </Link>
              </div>
            </section>
          ) : (
            <section className="card board-source" aria-labelledby="board-tips-title">
              <span className="eyebrow">Подсказки</span>
              <h2 id="board-tips-title">Как работать с доской</h2>
              <ul className="board-tips">
                <li>Карандаш и фигуры рисуются перетаскиванием, ластик удаляет элемент целиком.</li>
                <li>Линейка подписывает длину отрезка, а инструмент «Оси» ставит систему координат в точку нажатия.</li>
                <li>Кнопки вверху отменяют и повторяют действия, переключают сетку и выгружают PNG или JSON.</li>
                <li>Доска из задачи открывается кнопкой «Открыть доску» на странице задания.</li>
              </ul>
            </section>
          )}
          <section className="card board-source board-source--small">
            <h3>Горячие действия</h3>
            <div className="board-quick">
              <button type="button" className="btn btn--sm" onClick={exportPng}>
                <Download size={14} />
                PNG
              </button>
              <button type="button" className="btn btn--sm" onClick={exportJson}>
                <Save size={14} />
                JSON
              </button>
              <Link to="/boards" className="btn btn--sm">
                Все доски
              </Link>
            </div>
          </section>
        </aside>
      </div>

      {textDialog ? (
        <div className="board-modal" role="dialog" aria-modal="true" aria-labelledby="board-text-title">
          <form className="card board-modal__card" onSubmit={addText}>
            <h2 id="board-text-title">{textDialog.tool === 'formula' ? 'Добавить формулу' : 'Добавить текст'}</h2>
            <p>{textDialog.tool === 'formula' ? 'Введите формулу или обозначение, например F = ma или v = s / t.' : 'Можно добавить несколько строк.'}</p>
            <label htmlFor="board-text-input" className="sr-only">Текст надписи</label>
            <textarea
              id="board-text-input"
              className="textarea"
              value={textDialog.value}
              onChange={(event) => setTextDialog((current) => (current ? { ...current, value: event.target.value } : current))}
              autoFocus
              rows={3}
              maxLength={240}
              placeholder={textDialog.tool === 'formula' ? 'F = ma' : 'Подпись к чертежу'}
            />
            <div className="board-modal__actions">
              <button type="button" className="btn" onClick={() => setTextDialog(null)}>
                Отмена
              </button>
              <button type="submit" className="btn btn--primary" disabled={!textDialog.value.trim()}>
                Добавить
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {notice ? (
        <div className="builder-toast" role="status">
          <Check size={16} />
          {notice}
        </div>
      ) : null}

      <div className="sr-only" aria-live="polite">
        {buildCurrentRecordTitle()} · элементов: {elements.length}
      </div>
    </div>
  )
}
