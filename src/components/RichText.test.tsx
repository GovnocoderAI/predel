import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { RichText } from './RichText'

function renderContent(content: string) {
  return render(
    <MemoryRouter>
      <RichText content={content} />
    </MemoryRouter>,
  )
}

describe('рендер учебного текста', () => {
  it('превращает формулы в KaTeX', () => {
    const { container } = renderContent('Найдите корень уравнения $\\sqrt{3x+7}=4$.')
    expect(container.querySelector('.katex')).not.toBeNull()
    expect(container.textContent).toContain('Найдите корень уравнения')
  })

  it('поддерживает display-формулы, таблицы, списки и код', () => {
    const content = [
      '$$',
      'x^2-5x+4=0',
      '$$',
      '',
      '| x | y |',
      '| - | - |',
      '| 1 | 2 |',
      '',
      '- первый',
      '- второй',
      '',
      '```python',
      'print(1)',
      '```',
    ].join('\n')
    const { container } = renderContent(content)
    expect(container.querySelector('.katex-display')).not.toBeNull()
    expect(container.querySelector('table')).not.toBeNull()
    expect(container.querySelectorAll('li')).toHaveLength(2)
    expect(container.querySelector('pre code')?.textContent).toContain('print(1)')
  })

  it('не исполняет HTML из контента', () => {
    const { container } = renderContent('Опасно: <script>window.__xss = true</script> <img src=x onerror=alert(1)>')
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText(/Опасно/)).toBeInTheDocument()
  })

  it('различает внешние и внутренние ссылки', () => {
    renderContent('[ФИПИ](https://fipi.ru) и [банк](/math/tasks)')
    const external = screen.getByRole('link', { name: 'ФИПИ' })
    expect(external).toHaveAttribute('target', '_blank')
    expect(external).toHaveAttribute('rel', expect.stringContaining('noreferrer'))
    const internal = screen.getByRole('link', { name: 'банк' })
    expect(internal.getAttribute('href')).toContain('/math/tasks')
    expect(internal).not.toHaveAttribute('target')
  })

  it('не падает на сложной и длинной формуле', () => {
    const long = `$$\\sum_{k=1}^{100} \\frac{\\sqrt{k^2+1}}{k+\\frac{1}{k}} = \\int_0^1 \\frac{dx}{\\sqrt{1-x^2}}$$`
    const { container } = renderContent(long)
    expect(container.querySelector('.katex')).not.toBeNull()
  })
})
