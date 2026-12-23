import { openDB, type IDBPDatabase } from 'idb'
import { makeId } from './variants'

export const BOARD_WIDTH = 1600
export const BOARD_HEIGHT = 1000
export const PIXELS_PER_CM = 40

export type Point = { x: number; y: number }

export type BoardTool =
  | 'pencil'
  | 'eraser'
  | 'line'
  | 'ruler'
  | 'rect'
  | 'ellipse'
  | 'arrow'
  | 'text'
  | 'formula'
  | 'axes'

export type StrokeElement = { id: string; type: 'stroke'; points: Point[]; color: string; size: number }
export type SegmentElement =
  | { id: string; type: 'line'; a: Point; b: Point; color: string; size: number }
  | { id: string; type: 'ruler'; a: Point; b: Point; color: string; size: number }
  | { id: string; type: 'arrow'; a: Point; b: Point; color: string; size: number }
export type RectElement = { id: string; type: 'rect'; x: number; y: number; w: number; h: number; color: string; size: number }
export type EllipseElement = {
  id: string
  type: 'ellipse'
  cx: number
  cy: number
  rx: number
  ry: number
  color: string
  size: number
}
export type TextElement = { id: string; type: 'text' | 'formula'; x: number; y: number; text: string; color: string; size: number }
export type AxesElement = { id: string; type: 'axes'; x: number; y: number; color: string }
export type BoardElement = StrokeElement | SegmentElement | RectElement | EllipseElement | TextElement | AxesElement

export type BoardRecord = {
  id: string
  title: string
  sourceTaskId?: string
  createdAt: number
  updatedAt: number
  background: 'grid' | 'plain'
  elements: BoardElement[]
}

const DB_NAME = 'predel-boards'
const STORE = 'boards'
let dbPromise: Promise<IDBPDatabase> | null = null

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' })
      },
    })
  }
  return dbPromise
}

export async function listBoards(): Promise<BoardRecord[]> {
  const db = await getDb()
  const boards = (await db.getAll(STORE)) as BoardRecord[]
  return boards.filter(isBoardRecord).sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getBoard(id: string): Promise<BoardRecord | null> {
  const db = await getDb()
  const board = (await db.get(STORE, id)) as unknown
  return isBoardRecord(board) ? board : null
}

export async function putBoard(board: BoardRecord): Promise<void> {
  const db = await getDb()
  await db.put(STORE, board)
}

export async function removeBoard(id: string): Promise<void> {
  const db = await getDb()
  await db.delete(STORE, id)
}

export async function resetBoardsDbForTests(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise
    db.close()
  }
  dbPromise = null
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
    request.onblocked = () => resolve()
  })
}

export function createBoard(id: string, title: string, sourceTaskId?: string): BoardRecord {
  const now = Date.now()
  return {
    id,
    title,
    sourceTaskId,
    createdAt: now,
    updatedAt: now,
    background: 'grid',
    elements: [],
  }
}

export function newElementId(): string {
  return makeId('e')
}

export function isBoardRecord(value: unknown): value is BoardRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as Partial<BoardRecord>
  if (typeof record.id !== 'string' || typeof record.title !== 'string') return false
  if (record.background !== 'grid' && record.background !== 'plain') return false
  return Array.isArray(record.elements)
}

export function parseImportedBoard(raw: unknown, fallback: BoardRecord): BoardRecord | null {
  if (!isBoardRecord(raw)) return null
  const elements = raw.elements.filter((element): element is BoardElement => {
    if (!element || typeof element !== 'object') return false
    const candidate = element as Partial<BoardElement>
    return typeof candidate.id === 'string' && typeof candidate.type === 'string'
  })
  return {
    ...fallback,
    title: raw.title.trim() || fallback.title,
    updatedAt: Date.now(),
    background: raw.background,
    elements,
  }
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function distToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSq = dx * dx + dy * dy
  if (lengthSq === 0) return distance(point, a)
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSq))
  return distance(point, { x: a.x + dx * t, y: a.y + dy * t })
}

function textBox(element: TextElement): { x: number; y: number; w: number; h: number } {
  const lines = element.text.split('\n')
  const longest = Math.max(1, ...lines.map((line) => line.length))
  const w = longest * element.size * (element.type === 'formula' ? 0.56 : 0.58)
  const h = Math.max(1, lines.length) * element.size * 1.3
  return { x: element.x, y: element.y, w, h }
}

function elementHit(element: BoardElement, point: Point, threshold: number): boolean {
  if (element.type === 'stroke') {
    if (element.points.length === 0) return false
    if (element.points.length === 1) return distance(point, element.points[0]!) <= threshold + element.size / 2
    for (let index = 1; index < element.points.length; index += 1) {
      if (distToSegment(point, element.points[index - 1]!, element.points[index]!) <= threshold + element.size / 2) return true
    }
    return false
  }
  if (element.type === 'line' || element.type === 'ruler' || element.type === 'arrow') {
    return distToSegment(point, element.a, element.b) <= threshold + element.size / 2
  }
  if (element.type === 'rect') {
    const x2 = element.x + element.w
    const y2 = element.y + element.h
    return (
      distToSegment(point, { x: element.x, y: element.y }, { x: x2, y: element.y }) <= threshold + element.size / 2 ||
      distToSegment(point, { x: x2, y: element.y }, { x: x2, y: y2 }) <= threshold + element.size / 2 ||
      distToSegment(point, { x: x2, y: y2 }, { x: element.x, y: y2 }) <= threshold + element.size / 2 ||
      distToSegment(point, { x: element.x, y: y2 }, { x: element.x, y: element.y }) <= threshold + element.size / 2
    )
  }
  if (element.type === 'ellipse') {
    const rx = Math.max(1, Math.abs(element.rx))
    const ry = Math.max(1, Math.abs(element.ry))
    const normalized = Math.sqrt(((point.x - element.cx) / rx) ** 2 + ((point.y - element.cy) / ry) ** 2)
    return Math.abs(normalized - 1) * Math.min(rx, ry) <= threshold + element.size / 2
  }
  if (element.type === 'text' || element.type === 'formula') {
    const box = textBox(element)
    return (
      point.x >= box.x - threshold &&
      point.x <= box.x + box.w + threshold &&
      point.y >= box.y - threshold &&
      point.y <= box.y + box.h + threshold
    )
  }
  if (element.type === 'axes') {
    return point.x >= element.x - 190 - threshold && point.x <= element.x + 190 + threshold && point.y >= element.y - 130 - threshold && point.y <= element.y + 130 + threshold
  }
  return false
}

export function hitTest(elements: BoardElement[], point: Point, threshold = 10): BoardElement | null {
  for (let index = elements.length - 1; index >= 0; index -= 1) {
    const element = elements[index]!
    if (elementHit(element, point, threshold)) return element
  }
  return null
}

export function rulerLengthCm(a: Point, b: Point): number {
  return distance(a, b) / PIXELS_PER_CM
}

export function formatCm(value: number): string {
  return `${value.toFixed(1).replace('.', ',')} см`
}
