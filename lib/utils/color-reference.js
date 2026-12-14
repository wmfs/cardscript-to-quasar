// Design tokens (sc-35040). The host app sets them as CSS custom properties,
// e.g. --colour-border. Builders use token() so a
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
  'colour-neutral': '#e1e2e8',
  'space-0': '0',
  'space-1': '4px',
  'space-2': '8px',
  'space-3': '12px',
  'space-4': '16px',
  'space-6': '24px',
  'space-8': '32px'
}

function token (name) {
  if (!TOKENS[name]) throw new Error(`Unknown design token: ${name}`)
  return `var(--${name}, ${TOKENS[name]})`
}

// One colour list for every component (sc-34749). Cardscript colour names are
// design tokens; the host app sets a text-* and bg-* class for each.
// Each name has the forms a component needs:
// - colour: for text and Quasar color props (icons, timeline dots, controls, pagination)
// - line: on white (outlines, tab indicator)
// - fill: solid fill with its text colour (buttons, avatars, count badges, header rows)
// - tint: tint class with its own dark text (containers, status tags, chips, table rows)
const COLOURS = {
  brand: solid('brand', 'bg-info-container'),
  ok: solid('ok', 'bg-ok-container'),
  warn: solid('warn', 'bg-warn-container'),
  danger: solid('danger', 'bg-danger-container'),
  info: solid('info', 'bg-info-container'),
  live: solid('live', 'bg-danger-container'),
  link: solid('link', 'bg-info-container'),
  // grey: neutral fill and tint with dark text; text and lines use the subtle (secondary) text colour (7:1)
  grey: {
    colour: 'subtle',
    line: 'subtle',
    fill: { color: 'neutral', textColor: 'on-neutral' },
    tint: 'bg-neutral'
  },
  // Body text colour, for the old dark and black names
  body: {
    colour: 'body',
    line: 'body',
    fill: { color: 'body', textColor: 'white' },
    tint: 'bg-body text-white'
  }
}

function solid (name, tint) {
  return { colour: name, line: name, fill: { color: name, textColor: 'white' }, tint }
}

// Adaptive Cards names, kept so existing cards don't change
const ALIASES = {
  accent: 'brand',
  good: 'ok',
  warning: 'warn',
  attention: 'danger',
  light: 'grey',
  standard: 'grey',
  dark: 'body',
  black: 'body'
}

// Names a card can use: the token names, then the old names
const COLOUR_NAMES = ['brand', 'ok', 'warn', 'danger', 'info', 'grey', 'live', 'link', ...Object.keys(ALIASES)]

function resolve (name) {
  if (typeof name !== 'string') return undefined
  return COLOURS[ALIASES[name] || name]
}

// Colour for text-* classes and Quasar color props, or undefined for an unknown name
function colour (name) {
  const c = resolve(name)
  return c && c.colour
}

function line (name) {
  const c = resolve(name)
  return c && c.line
}

function fill (name) {
  const c = resolve(name)
  return c && c.fill
}

function tint (name) {
  const c = resolve(name)
  return c && c.tint
}

module.exports = {
  COLOURS,
  ALIASES,
  COLOUR_NAMES,
  TOKENS,
  token,
  colour,
  line,
  fill,
  tint
}
