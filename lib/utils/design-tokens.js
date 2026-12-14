// Design tokens (sc-35040, spacing sc-34748). The host app sets them as CSS custom properties,
// e.g. --colour-border or --space-3. Builders use token() so a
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

module.exports = { TOKENS, token }
