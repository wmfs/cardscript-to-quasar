// The title as plain text, for use in error messages and the error summary.
// Titles can hold HTML, e.g. a question then a list of what it covers:
//   "Has the responsible person displayed fire safety instructions?<br />This should include:<ul><li>...</li></ul>"
// Messages are text, so the tags would show. Only the first line is used (the question itself):
// the rest is detail for the label, not the message.
const BREAKS = /<\s*(br|p|div|ul|ol|li|h[1-6]|table|tr)\b[^>]*>|<\s*\/\s*(p|div|ul|ol|li|h[1-6]|table|tr)\s*>/gi

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ', '#39': '\'' }

module.exports = function messageTitle (title) {
  if (typeof title !== 'string') return ''
  const text = title
    .replace(BREAKS, '\n')
    .replace(/<\/?[a-zA-Z!][^>]*>/g, '') // tags only: a "<" with a space after it is text
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (m, e) => ENTITIES[e])
  const firstLine = text.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).find(l => l)
  return firstLine || ''
}
