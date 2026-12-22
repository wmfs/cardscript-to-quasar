const applySpacing = require('./../utils/apply-spacing')
const applySeparator = require('./../utils/apply-separator')

module.exports = function (definition, options) {
  const {
    id,
    separator,
    spacing,
    showWhen,
    gutter
  } = definition

  let div = '<div'

  if (showWhen) div += ` v-if="${showWhen}"`
  if (typeof id === 'string' && id.trim()) div += ` id="CARDSCRIPT_${id}"`

  const classes = ['row']
  const styles = []

  applySpacing({ spacing, classes })

  // gutter (sc-35457): space between the columns only, so the first column lines up with
  // the content above it (spacing: padding on a column pads its outer edge too)
  if (GUTTERS[gutter]) classes.push(`q-col-gutter-x-${GUTTERS[gutter]}`)
  applySeparator({ separator, styles })

  if (classes.length > 0) div += ` class="${classes.join(' ')}"`
  if (styles.length > 0) div += ` style="${styles.join('; ')}"`

  return `${div}>`
}

const GUTTERS = { small: 'sm', medium: 'md', large: 'lg' }
