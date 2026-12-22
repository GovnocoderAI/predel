import type { Components } from 'react-markdown'
import ReactMarkdown from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { Link } from 'react-router-dom'
import 'katex/dist/katex.min.css'
import './rich-text.css'

const components: Components = {
  a: ({ href, children }) => {
    const target = href ?? ''
    if (target.startsWith('/')) {
      return <Link to={target}>{children}</Link>
    }
    const external = /^https?:\/\//.test(target)
    return (
      <a href={target} target={external ? '_blank' : undefined} rel={external ? 'noreferrer noopener' : undefined}>
        {children}
      </a>
    )
  },
  table: ({ children }) => (
    <div className="rich-table">
      <table>{children}</table>
    </div>
  ),
}

type RichTextProps = {
  content: string
  className?: string
}

export function RichText({ content, className = '' }: RichTextProps) {
  return (
    <div className={`rich-text ${className}`.trim()}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: 'ignore' }]]}
        components={components}
        skipHtml
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
