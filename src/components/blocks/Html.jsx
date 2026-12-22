/** Rendered HTML from trusted editorial content. */
export default function Html({ html, className, inline = false }) {
  const Tag = inline ? 'span' : 'div'
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: inline ? html.replace(/<\/?p>/g, ' ') : html }} />
}
