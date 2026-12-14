// Design tokens (sc-35040). The host app (tymly-frontend-quasar-v2, src/css/tokens.scss)
// sets them as CSS custom properties, e.g. --colour-border. Builders use token() so a
// card changes when a token value changes. The fallback is the signed-off value, for
// hosts that don't set the tokens.
const TOKENS = {
  'colour-brand': '#005EA5',
  'colour-accent': '#4d2953',
  'colour-link': '#005EA5',
  'colour-text': '#0b0c0c',
  'colour-text-secondary': '#505a5f',
  'colour-border': '#b1b4b6',
  'colour-border-strong': '#858b8f',
  'colour-border-input': '#0b0c0c',
  'colour-page': '#f4f8fb',
  'colour-surface': '#ffffff',
  'colour-ok': '#006d3a',
  'colour-warn': '#c25400',
  'colour-danger': '#ba1a1a',
  'colour-live': '#ba1a1a',
  'colour-info': '#005EA5',
  'colour-neutral': '#e1e2e8'
}

function token (name) {
  if (!TOKENS[name]) throw new Error(`Unknown design token: ${name}`)
  return `var(--${name}, ${TOKENS[name]})`
}

// Cardscript colour names to Quasar colour names. Quasar's primary, positive,
// negative and warning are mapped to tokens in the host app. One list for every
// component, on tokens only, is sc-34749.
const COLORS = {
  accent: 'primary',
  good: 'positive',
  warning: 'warning', // was Quasar orange, which failed contrast with white text
  attention: 'negative',
  light: 'grey-3', // 'light',
  dark: 'dark',
  standard: 'grey-5',
  black: 'black'
}

// Cardscript colour names on solid fills (buttons, avatars, count badges): Quasar
// colour and text colour. light and standard are one neutral with dark text.
const FILLS = {
  accent: { color: 'primary', textColor: 'white' },
  good: { color: 'positive', textColor: 'white' },
  warning: { color: 'warning', textColor: 'white' },
  attention: { color: 'negative', textColor: 'white' },
  light: { color: 'neutral', textColor: 'on-neutral' },
  standard: { color: 'neutral', textColor: 'on-neutral' },
  dark: { color: 'dark', textColor: 'white' },
  black: { color: 'black', textColor: 'white' }
}

// Cardscript colour names as tints (containers, status tags, chips, table rows):
// the host app's classes set the tint background and the dark text on it.
const TINTS = {
  accent: 'bg-info-container',
  good: 'bg-ok-container',
  warning: 'bg-warn-container',
  attention: 'bg-danger-container',
  light: 'bg-neutral',
  standard: 'bg-neutral',
  dark: 'bg-dark text-white',
  black: 'bg-black text-white'
}

// Cardscript colour names as lines on white (outlines, tab indicator): light and
// standard would be too faint, so they use the secondary text colour (7:1)
function line (color) {
  if (color === 'light' || color === 'standard') return 'text-secondary'
  return COLORS[color]
}

function fill (color) {
  return FILLS[color]
}

function tint (color) {
  return TINTS[color]
}

module.exports = {
  COLORS,
  TEXT_WHITE: ['accent', 'good', 'attention', 'dark', 'warning', 'black'],
  TOKENS,
  token,
  FILLS,
  TINTS,
  fill,
  tint,
  line
}
