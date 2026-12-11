const applySpacing = require('./apply-spacing')
const applySeparator = require('./apply-separator')

// spacing and separator for builders that don't lay them out themselves.
// Only applied when the card sets them, so existing cards don't move.
module.exports = function applyElementLayout ({ spacing, separator }, tag) {
  if (!tag) return
  const classes = []
  const styles = []
  if (spacing !== undefined && spacing !== null) applySpacing({ spacing, classes })
  applySeparator({ separator, styles })
  if (classes.length) mergeAttribute(tag, 'class', classes.join(' '), ' ')
  if (styles.length) mergeAttribute(tag, 'style', styles.join('; '), '; ')
}

// Adds to an existing class or style attribute rather than adding a second one
function mergeAttribute (tag, name, value, separator) {
  const i = tag.attributes.findIndex(a => a.startsWith(`${name}="`))
  if (i === -1) tag.addAttribute(name, value)
  else tag.attributes[i] = tag.attributes[i].replace(/;?\s*"$/, `${separator}${value}"`)
}
