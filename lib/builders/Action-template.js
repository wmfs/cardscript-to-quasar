const ComponentBuilder = require('./../utils/Component-builder')
const { hostRequest } = require('./../utils/host-request')
const { inspect } = require('./../utils/local-util')
const { applyButtonStyle, styleName } = require('./../utils/button-style')
const applyTooltip = require('./../utils/apply-tooltip')
const { isLookup, lookupRequest, clearRequest } = require('./../utils/lookups')
const cardListTracker = require('./../utils/card-list-tracker')
const ACTION_SET_STYLES = ['list', 'dropdown']

module.exports = function ActionTemplate (definition, elementOptions, additionalOptions) {
  const {
    ActionSet,
    ActionStyle
  } = elementOptions

  // A lookup's state is card data (data.<id>), which a CardList row doesn't have
  if (isLookup(definition) && cardListTracker.insideACardList()) {
    throw new Error(`Action.Execute lookup '${definition.id}' can't be inside a CardList`)
  }

  const builder = new ComponentBuilder(definition)

  // A plain Action.Execute (no ctxPaths) has a key, so the host can show a spinner on its button while it runs
  const runKey = definition.type === 'Action.Execute' && !isLookup(definition) ? executeKey(definition, elementOptions) : undefined
  const onClick = elementOptions.internalOnClick || getOnClick(definition, runKey)

  // A lookup is always a button, so it can show its spinner (sc-35263)
  if (ActionSet && ACTION_SET_STYLES.includes(ActionStyle) && !isLookup(definition)) {
    actionSet(builder, ActionStyle, onClick, definition)
  } else {
    button(builder, onClick, definition, runKey)
    if (isLookup(definition) && definition.showClear) clearButton(builder, definition, elementOptions)
  }

  return builder.compile()
}

// In a list or dropdown an action is a link or menu item, not a button, so only `warning` changes
// its look (red, for destructive items). `tooltip` shows on hover, as on buttons.
function actionSet (builder, ActionStyle, onClick, definition) {
  const {
    title
  } = definition

  const classes = []

  if (styleName(definition) === 'warning') {
    classes.push('text-danger')
  }

  if (ActionStyle === 'list') {
    classes.push('q-px-none')
  }

  const item = builder.addTag('q-item')

  if (ActionStyle === 'dropdown') {
    item.addAttribute('clickable', null)
  } else {
    classes.push('item-label')
  }

  item.addAttribute('class', classes.join(' '))

  if (definition.icon) {
    item
      .addChildTag('q-item-section')
      .addAttribute('avatar', null)
      .addChildTag('q-icon')
      .addAttribute('name', definition.icon)
  }

  const section = item.addChildTag('q-item-section')

  section
    .addChildTag('q-item-label')
    .addAttribute('@click', onClick)
    .content(title)

  const tooltipText = textOf(definition.tooltip)
  if (tooltipText) {
    item.addAttribute('aria-description', tooltipText)
    applyTooltip({ source: item, tooltip: tooltipText, icon: false, popup: false })
  }
}

function button (builder, onClick, definition, runKey) {
  const {
    disableWhen,
    icon,
    title,
    tooltip
  } = definition

  const btn = builder
    .addTag('q-btn')
    .addAttribute('label', title)
    .addAttribute('icon', icon)
    .addAttribute('class', 'q-mb-sm q-mr-sm')
    .addAttribute('@click', onClick)
    .addAttribute('no-caps', null)
    .addAttribute('unelevated', null)

  if (isLookup(definition)) {
    // Spinner on the button, and no second search while one is running (sc-35263)
    const loading = `data.${definition.id}.loading`
    btn.addAttribute(':loading', loading)
    btn.addAttribute(':disable', disableWhen ? `${loading} || (${disableWhen})` : loading)
  } else if (runKey) {
    // internals.executing[key] is set by the host while it runs, after a short delay so quick runs don't flash (sc-35263)
    const running = `!!(internals.executing && internals.executing['${runKey}'])`
    btn.addAttribute(':loading', running)
    btn.addAttribute(':disable', disableWhen ? `${running} || (${disableWhen})` : running)
  } else if (disableWhen) {
    btn.addAttribute(':disable', disableWhen)
  }

  applyButtonStyle(btn, definition)

  const tooltipText = textOf(tooltip)

  // Icon only: a round icon button, named by its tooltip. Without one, the icon name in words
  // (content_copy: "Content copy") is the best we have, so give icon-only buttons a tooltip
  if (icon && !title) {
    btn
      .addAttribute('round', null)
      .addAttribute('aria-label', tooltipText || iconWords(icon))
  } else if (tooltipText) {
    btn.addAttribute('aria-description', tooltipText)
  } else if (title) {
    // The full label, for when a long one is cut short on a phone (sc-35350)
    btn.addAttribute('title', title)
  }

  if (tooltipText) {
    applyTooltip({ source: btn, tooltip: tooltipText, icon: false, popup: false })
  }
}

// Puts the lookup's search fields back to how they started and clears its results
function clearButton (builder, definition, options) {
  const btn = builder
    .addTag('q-btn')
    .addAttribute('label', definition.clearTitle || 'Clear')
    .addAttribute('class', 'q-mb-sm q-mr-sm')
    .addAttribute('@click', clearRequest(definition))
    .addAttribute('no-caps', null)
    .addAttribute('unelevated', null)
    .addAttribute(':disable', `data.${definition.id}.loading`)

  applyButtonStyle(btn, { type: 'Action.Execute', style: 'secondary' })
}

function textOf (tooltip) {
  return typeof tooltip === 'object' && tooltip !== null ? tooltip.text : tooltip
}

function iconWords (icon) {
  const words = String(icon).replace(/^(fa[srb]?|mdi|sym_[ors]|o|r|s)[_-]/, '').replace(/[_-]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

// The key a plain Action.Execute runs under: its id, or its place in the card
function executeKey (definition, options) {
  if (definition.id) return String(definition.id).replace(/'/g, '')
  options.executeCount = (options.executeCount || 0) + 1
  return `execute${options.executeCount}`
}

function getOnClick (definition, runKey) {
  const {
    id,
    type,
    title,
    stateMachineName,
    input,
    url,
    data,
    text,
    ignoreValidation = false,
    validateInputs
  } = definition

  return {
    'Action.Cancel': 'action(\'CancelCard\')',
    'Action.NextTab': `action('NextTab', '${id}')`,
    'Action.OpenUrl': `openURL(parseTemplate('${url}'))`,
    'Action.PreviousTab': `action('PreviousTab', '${id}')`,
    'Action.CopyToClipboard': `action('CopyToClipboard', '${text || ''}' )`,
    'Action.Execute': isLookup(definition)
      ? lookupRequest(definition, type)
      : hostRequest({ type: 'fetch', from: type, endpoint: { stateMachineName, input }, key: runKey, validateInputs: Array.isArray(validateInputs) && validateInputs.length ? validateInputs : undefined }),
    'Action.PushCard': hostRequest({ type: 'launch', from: type, mode: 'push', launch: { stateMachineName, input, title } }),
    'Action.ReplaceCard': hostRequest({ type: 'launch', from: type, mode: 'replace', launch: { stateMachineName, input, title } }),
    'Action.Submit': `action('SubmitCard', ${inspect({ data, ignoreValidation })} )`,
    'Action.PrintCard': 'action(\'PrintCard\')'
  }[type]
}
