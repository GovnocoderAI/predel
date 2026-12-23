import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  createBoard,
  distToSegment,
  formatCm,
  getBoard,
  hitTest,
  listBoards,
  parseImportedBoard,
  putBoard,
  removeBoard,
  resetBoardsDbForTests,
  rulerLengthCm,
  type BoardElement,
} from './boards'

beforeEach(async () => {
  await resetBoardsDbForTests()
})

describe('геометрия доски', () => {
  it('считает расстояние до отрезка и длину линейки', () => {
    expect(distToSegment({ x: 5, y: 5 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(5)
    expect(distToSegment({ x: 15, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(5)
    expect(distToSegment({ x: 3, y: 4 }, { x: 0, y: 0 }, { x: 0, y: 0 })).toBe(5)
    expect(rulerLengthCm({ x: 0, y: 0 }, { x: 120, y: 0 })).toBe(3)
    expect(formatCm(2.5)).toBe('2,5 см')
  })

  it('находит верхний элемент под курсором', () => {
    const elements: BoardElement[] = [
      { id: 's', type: 'stroke', points: [{ x: 10, y: 10 }, { x: 100, y: 10 }], color: '#000', size: 4 },
      { id: 'l', type: 'line', a: { x: 0, y: 100 }, b: { x: 100, y: 100 }, color: '#000', size: 2 },
      { id: 'r', type: 'rect', x: 10, y: 20, w: 80, h: 50, color: '#000', size: 2 },
      { id: 'e', type: 'ellipse', cx: 300, cy: 300, rx: 80, ry: 40, color: '#000', size: 2 },
      { id: 't', type: 'text', x: 500, y: 500, text: 'Сила', color: '#000', size: 20 },
      { id: 'f', type: 'formula', x: 700, y: 500, text: 'F=ma', color: '#000', size: 24 },
      { id: 'a', type: 'axes', x: 1200, y: 500, color: '#000' },
    ]
    expect(hitTest(elements, { x: 50, y: 4 })?.id).toBe('s')
    expect(hitTest(elements, { x: 50, y: 99 })?.id).toBe('l')
    expect(hitTest(elements, { x: 10, y: 80 })?.id).toBe('r')
    expect(hitTest(elements, { x: 50, y: 50 })).toBeNull()
    expect(hitTest(elements, { x: 380, y: 300 })?.id).toBe('e')
    expect(hitTest(elements, { x: 510, y: 505 })?.id).toBe('t')
    expect(hitTest(elements, { x: 705, y: 510 })?.id).toBe('f')
    expect(hitTest(elements, { x: 1199, y: 500 })?.id).toBe('a')
    expect(hitTest([], { x: 0, y: 0 })).toBeNull()
  })

  it('возвращает верхний из перекрывающихся элементов', () => {
    const elements: BoardElement[] = [
      { id: 'a', type: 'line', a: { x: 0, y: 0 }, b: { x: 100, y: 0 }, color: '#000', size: 2 },
      { id: 'b', type: 'line', a: { x: 0, y: 0 }, b: { x: 100, y: 0 }, color: '#000', size: 2 },
    ]
    expect(hitTest(elements, { x: 50, y: 1 })?.id).toBe('b')
  })
})

describe('хранилище досок', () => {
  it('создаёт, сохраняет, читает, сортирует и удаляет доски', async () => {
    const first = createBoard('board-1', 'Первая доска')
    const second = { ...createBoard('board-2', 'Вторая доска', 'math-01-01'), updatedAt: Date.now() + 50 }
    await putBoard(first)
    await putBoard(second)
    expect((await getBoard('board-1'))?.title).toBe('Первая доска')
    expect(await getBoard('missing')).toBeNull()
    expect((await listBoards()).map((board) => board.id)).toEqual(['board-2', 'board-1'])
    await removeBoard('board-1')
    expect(await getBoard('board-1')).toBeNull()
    expect(await listBoards()).toHaveLength(1)
  })

  it('сохраняет элементы и настройки фона', async () => {
    const board = createBoard('board-3', 'С элементами')
    board.background = 'plain'
    board.elements = [{ id: 'e1', type: 'line', a: { x: 0, y: 0 }, b: { x: 50, y: 50 }, color: '#123456', size: 3 }]
    await putBoard(board)
    const loaded = await getBoard('board-3')
    expect(loaded?.background).toBe('plain')
    expect(loaded?.elements).toHaveLength(1)
  })
})

describe('импорт доски', () => {
  it('принимает корректный JSON и отклоняет мусор', () => {
    const fallback = createBoard('board-x', 'Резерв')
    expect(parseImportedBoard(null, fallback)).toBeNull()
    expect(parseImportedBoard({ id: 'x' }, fallback)).toBeNull()
    const imported = parseImportedBoard(
      {
        id: 'other',
        title: 'Импорт',
        background: 'plain',
        elements: [
          { id: 'ok', type: 'text', x: 0, y: 0, text: 'Привет', color: '#000', size: 20 },
          { bad: true },
        ],
      },
      fallback,
    )
    expect(imported?.id).toBe('board-x')
    expect(imported?.title).toBe('Импорт')
    expect(imported?.background).toBe('plain')
    expect(imported?.elements).toHaveLength(1)
    expect(parseImportedBoard({ id: 'x', title: '   ', background: 'grid', elements: [] }, fallback)?.title).toBe('Резерв')
  })
})
