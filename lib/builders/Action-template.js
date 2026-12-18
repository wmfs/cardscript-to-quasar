const ComponentBuilder = require('./../utils/Component-builder')
const { hostRequest } = require('./../utils/host-request')
const { inspect } = require('./../utils/local-util')
const { applyButtonStyle } = require('./../utils/button-style')
const applyTooltip = require('./../utils/apply-tooltip')
const ACTION_SET_STYLES = ['list', 'dropdown']

module.exports = function ActionTemplate (definition, elementOptions, additionalOptions) {
  const {
    ActionSet,
    ActionStyle
  } = elementOptions

  const builder = new ComponentBuilder(definition)

  const onClick = elementOptions.internalOnClick || getOnClick(definition)

  if (ActionSet && ACTION_SET_STYLES.includes(ActionStyle)) {
    actionSet(builder, ActionStyle, onClick, definition)
  } else {
    button(builder, onClick, definition)
  }

  return builder.compile()
}

function actionSet (builder, ActionStyle, onClick, definition) {
  const {
    title
  } = definition

  const classes = []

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
}

function button (builder, onClick, definition) {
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

  if (disableWhen) {
    btn.addAttribute(':disable', disableWhen)
  }

  applyButtonStyle(btn, definition)

  const tooltipText = typeof tooltip === 'object' && tooltip !== null ? tooltip.text : tooltip

  // Icon only: a round icon button, named by its tooltip (or its icon if it has none)
  if (icon && !title) {
    btn
      .addAttribute('round', null)
      .addAttribute('aria-label', tooltipText || icon)
  } else if (tooltipText) {
    btn.addAttribute('aria-description', tooltipText)
  }

  if (tooltipText) {
    applyTooltip({ source: btn, tooltip: tooltipText, icon: false, popup: false })
  }
}

function getOnClick (definition) {
  const {
    id,
    type,
    title,
    stateMachineName,
    input,
    url,
    data,
    text,
    ignoreValidation = false
  } = definition

  return {
    'Action.Cancel': 'action(\'CancelCard\')',
    'Action.NextTab': `action('NextTab', '${id}')`,
    'Action.OpenUrl': `openURL(parseTemplate('${url}'))`,
    'Action.PreviousTab': `action('PreviousTab', '${id}')`,
    'Action.CopyToClipboard': `action('CopyToClipboard', '${text || ''}' )`,
    'Action.ApiLookup': hostRequest({ type: 'fetch', from: type, endpoint: { stateMachineName, input } }),
    'Action.PushCard': hostRequest({ type: 'launch', from: type, mode: 'push', launch: { stateMachineName, input, title } }),
    'Action.ReplaceCard': hostRequest({ type: 'launch', from: type, mode: 'replace', launch: { stateMachineName, input, title } }),
    'Action.Submit': `action('SubmitCard', ${inspect({ data, ignoreValidation })} )`,
    'Action.PrintCard': 'action(\'PrintCard\')'
  }[type]
}
