/** Trusted HTML rendered from the repo's Markdown content at build time. */
export default function Html({ html, className, inline = false }) {
  const Tag = inline ? 'span' : 'div'
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: inline ? html.replace(/<\/?p>/g, ' ') : html }} />
}
