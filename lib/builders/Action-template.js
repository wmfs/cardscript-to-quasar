const ComponentBuilder = require('./../utils/Component-builder')
const { hostRequest } = require('./../utils/host-request')
const { inspect } = require('./../utils/local-util')
const { fill } = require('./../utils/color-reference')
const STYLES = ['standard', 'positive', 'primary']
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

  const section = item.addChildTag('q-item-section')

  section
    .addChildTag('q-item-label')
    .addAttribute('@click', onClick)
    .content(title)
}

function button (builder, onClick, definition) {
  const {
    disableWhen,
    title
  } = definition

  const btn = builder
    .addTag('q-btn')
    .addAttribute('label', title)
    .addAttribute('class', 'q-mb-sm q-mr-sm')
    .addAttribute('@click', onClick)
    .addAttribute('no-caps', null)
    .addAttribute('unelevated', null)

  if (disableWhen) {
    btn.addAttribute(':disable', disableWhen)
  }

  const { buttonColor, textColor } = buttonColors(definition)
  btn.addAttribute('color', buttonColor)
  btn.addAttribute('text-color', textColor)
}

function buttonColors ({ type, color, style }) {
  const standardStyleActions = ['Action.Cancel', 'Action.NextTab', 'Action.PreviousTab']
  const positiveStyleActions = ['Action.Submit']

  let colourName = 'accent'

  if (fill(color)) {
    colourName = color
  } else if (style && STYLES.includes(style)) {
    colourName = { standard: 'standard', positive: 'good', primary: 'accent' }[style]
  } else if (standardStyleActions.includes(type)) {
    colourName = 'standard'
  } else if (positiveStyleActions.includes(type)) {
    colourName = 'good'
  }

  // Standard buttons are neutral with dark text (sc-35033)
  const { color: buttonColor, textColor } = fill(colourName)
  return { buttonColor, textColor }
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
