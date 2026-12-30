// Design system button styles for every action (sc-34933).
// The style sets the look (solid, outlined or text only); `color` can change the colour.
// Each button gets an action-btn--<style> class, so the host app can lay out card actions
// by style (e.g. secondary buttons as links on phones), and action-btn--coloured when `color` is set.
const { fill, line, colour } = require('./color-reference')

const STYLES = {
  start: { variant: 'solid', colour: 'ok' }, // begins a form or task
  primary: { variant: 'solid', colour: 'brand' }, // the main action
  secondary: { variant: 'outline', colour: 'brand' }, // Back, Cancel and other actions
  quiet: { variant: 'text', colour: 'link' }, // minor actions
  warning: { variant: 'solid', colour: 'danger' } // destructive actions, named for what they do
}

// Adaptive Cards names, kept so existing cards still work
const ALIASES = { positive: 'start', standard: 'secondary' }

// Style when the card doesn't give one
const DEFAULTS = {
  'Action.Submit': 'start',
  'Action.Cancel': 'secondary',
  'Action.NextTab': 'secondary',
  'Action.PreviousTab': 'secondary'
}

const STYLE_NAMES = [...Object.keys(STYLES), ...Object.keys(ALIASES)]

function styleName ({ type, style, color }) {
  const named = ALIASES[style] || style
  if (STYLES[named]) return named
  // A colour on its own has always meant a solid button in that colour
  if (fill(color)) return 'primary'
  return DEFAULTS[type] || 'primary'
}

// Quasar attributes for the button, as [name, value] pairs (null for a flag)
function buttonStyle (definition) {
  const name = styleName(definition)
  const { variant } = STYLES[name]
  const colourName = fill(definition.color) ? definition.color : STYLES[name].colour

  const classes = ['action-btn', `action-btn--${name}`]
  // A colour of its own (not grey), so the host app keeps it when it restyles buttons, e.g. as links on phones
  if (fill(definition.color) && fill(definition.color).color !== 'neutral') classes.push('action-btn--coloured')
  const attributes = [['class', classes.join(' ')]]

  if (variant === 'solid') {
    const { color, textColor } = fill(colourName)
    attributes.push(['color', color], ['text-color', textColor])
  } else if (variant === 'outline') {
    attributes.push(['outline', null], ['color', line(colourName)])
  } else {
    attributes.push(['flat', null], ['color', colour(colourName)])
  }

  return { name, attributes }
}

function applyButtonStyle (btn, definition) {
  const { attributes } = buttonStyle(definition)
  for (const [name, value] of attributes) btn.addAttribute(name, value)
  return btn
}

module.exports = { STYLES, ALIASES, DEFAULTS, STYLE_NAMES, styleName, buttonStyle, applyButtonStyle }
