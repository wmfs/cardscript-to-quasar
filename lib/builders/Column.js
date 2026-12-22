const applySpacing = require('./../utils/apply-spacing')
const applySeparator = require('./../utils/apply-separator')

module.exports = function (definition, options) {
  const {
    // selectAction,
    style,
    width,
    id,
    spacing,
    separator,
    showWhen,
    sticky,
    height
  } = definition

  const classes = []
  const styles = []

  if (style === 'emphasis') classes.push('bg-light')

  applySpacing({ spacing, classes })
  applySeparator({ separator, styles })

  // sticky (sc-35457): the column stays in view while the page scrolls, e.g. a map beside a long list
  if (sticky === true) styles.push('position: sticky', 'top: 16px', 'align-self: flex-start')

  // height (sc-35457): a fixed height (CSS, e.g. "calc(100vh - 300px)"), with its own scroll bar,
  // e.g. a long list beside a map that stays put. A little padding (not on the left, which a gutter sets) so focus outlines aren't clipped
  if (isCssLength(height)) styles.push(`height: ${height}`, 'overflow-y: auto', 'padding-top: 4px', 'padding-bottom: 4px', 'padding-right: 4px')

  // todo - small screens

  if (width === 'auto') {
    classes.push('col-auto')
  } else if (width === 'stretch') {
    classes.push('col')
  } else if (Number.isInteger(width) && (width > 0 && width <= 12)) {
    classes.push(`col-sm-${width}`)
    classes.push('col-xs-12')
  } else {
    classes.push('col-md')
    classes.push('col-xs-12')
  }

  let div = `<div class="${classes.join(' ')}"`
  if (styles.length > 0) div += ` style="${styles.join('; ')}"`

  if (showWhen) div += ` v-if="${showWhen}"`
  if (id) div += ` id="${id}"`

  div += '>'
  return div
}

// A CSS length or calc()/min()/max() of lengths: nothing that could end the style attribute
function isCssLength (value) {
  return typeof value === 'string' && /^[\w\s.%()+\-*/,]+$/.test(value.trim())
}
