const applySpacing = require('./../utils/apply-spacing')
const { token } = require('./../utils/design-tokens')

// One row of a task list (GOV.UK task list pattern, sc-35349): the link on the left, its status
// tag on the right, on the same line at every width. The link column takes the remaining space,
// the tag column sizes to its text. Index.js fills the parts: link, then status, then hint text,
// so screen readers read the link and then its status.
module.exports = function (definition, options) {
  const {
    id,
    spacing = 'none',
    showWhen
  } = definition

  let div = '<div'

  if (showWhen) div += ` v-if="${showWhen}"`
  if (typeof id === 'string' && id.trim()) div += ` id="CARDSCRIPT_${id}"`

  const classes = ['task-list-item']
  applySpacing({ spacing, classes })
  div += ` class="${classes.join(' ')}"`

  const styles = [
    'display: grid',
    'grid-template-columns: minmax(0, 1fr) auto',
    `column-gap: ${token('space-4')}`,
    'align-items: start',
    `border-bottom: 1px solid ${token('colour-border')}`
  ]
  div += ` style="${styles.join('; ')}"`

  return `${div}>`
}

module.exports.parts = {
  link: '<div class="task-list-item__link" style="grid-column: 1; grid-row: 1; min-width: 0">',
  // Top padding lines the tag up with the first line of the link text, so it stays top-right
  // when the link wraps
  status: `<div class="task-list-item__status" style="grid-column: 2; grid-row: 1; padding-top: ${token('space-2')}; white-space: nowrap">`,
  hint: `<div class="task-list-item__hint" style="grid-column: 1; grid-row: 2; min-width: 0; padding-bottom: ${token('space-2')}">`
}
