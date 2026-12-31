// Input.Date, Input.DateTime and Input.Time (sc-34894).
//
// The host app provides two Vue components, which read, limit and format dates with `dates` from
// @wmfs/cardscript-schema. See "Dates and times" in the README for their props and events.
// - cardscript-date-input: one box to type in, with a button that opens a calendar or a clock
// - cardscript-date-boxes: a box each for day, month and year (and time), for style: 'boxes'

const ComponentBuilder = require('./Component-builder')
const { hostRequest } = require('./host-request')
const applySpacing = require('./apply-spacing')
const applySeparator = require('./apply-separator')
const { applyFormField, applyInputAttributes, applyFieldsetAttributes, touchOnLeave, extraHintId, errorCheck } = require('./apply-form-field')
const applyComponentId = require('./apply-component-id')
const { inspect } = require('./local-util')
const { titleExpression } = require('./title-expression')
const messageTitle = require('./message-title')
const attribute = require('./json-attribute')
const { dates } = require('@wmfs/cardscript-schema')

const EXAMPLES = {
  'Input.Date': 'For example, 31/3/2026',
  'Input.DateTime': 'For example, 31/3/2026 14:30',
  'Input.Time': 'For example, 14:30'
}

/**
 * @param {object} definition the element: only what all three have is read from it
 * @param {object} own what only some of them have: style, withSeconds, autocomplete, onChangeResetDataPaths and
 * onSelectionEndpoint
 */
module.exports = function dateField (definition, own) {
  const {
    id,
    type,
    title,
    subtitle,
    icon,
    tooltip,
    tag,
    spacing,
    separator,
    min,
    max,
    clearable
  } = definition
  const { style, withSeconds, autocomplete } = own

  const isBoxes = style === 'boxes'
  // How to type it. Boxes say what goes in each one
  const extraHints = isBoxes ? [] : [EXAMPLES[type]]

  const builder = new ComponentBuilder(definition)
  const div = builder.addTag(isBoxes ? 'fieldset' : 'div')

  applyComponentId(div, id)
  applyFormField({ source: div, id, title, icon, tooltip, tag, subtitle, extraHints, labelFor: !isBoxes, legend: isBoxes })

  const input = div.addChildTag(isBoxes ? 'cardscript-date-boxes' : 'cardscript-date-input')

  if (isBoxes) {
    applyFieldsetAttributes(div, { id, subtitle })
    input
      .addAttribute('for', `cardscript-input-${id}`)
      .addAttribute(':invalid', errorCheck(id))
    // Only the user's own date of birth can be filled in by the browser
    if (autocomplete === 'bday') input.addAttribute('autocomplete', 'bday')
  } else {
    applyInputAttributes(input, { id, subtitle, describedBy: extraHints.map((hint, i) => extraHintId(id, i)) })
  }

  const dataPath = `${input.getDataPath()}.${id}`
  const typedPath = dates.typedKey(dataPath)

  input
    .addAttribute('@blur', touchOnLeave(id, typedPath))
    // What `dates` needs to know, and nothing the card's data can change
    .addAttribute(':field', attribute({ type, min, max, withSeconds: withSeconds === true || undefined }))
    // For limits from other answers
    .addAttribute(':data', 'data')

  // Names the buttons, so they aren't all just "Choose date"
  const name = messageTitle(title)
  if (name) input.addAttribute(':label', titleExpression(name).replace(/&/g, '&amp;').replace(/"/g, '&quot;'))
  if (clearable === true) input.addAttribute('clearable', null)

  bind(input, { type, ...own }, dataPath, typedPath)

  applySpacing({ spacing, source: div })
  applySeparator({ separator, source: div })

  return builder.compile()
}

// The answer is null while what the user typed isn't a real date, and what they typed is kept beside it, so they
// don't lose it and it can't be submitted. entered is only for a real one: that's when other answers are reset,
// and the host fetches
function bind (input, { type, onChangeResetDataPaths: resetDataPaths, onSelectionEndpoint: endpoint }, dataPath, typedPath) {
  const reset = Array.isArray(resetDataPaths) && resetDataPaths.length > 0 ? inspect(resetDataPaths) : null
  const fetch = endpoint ? `, ${hostRequest({ type: 'fetch', from: type, endpoint })}` : ''

  input
    .addAttribute(':model-value', dataPath)
    .addAttribute('@update:model-value', `val => (${dataPath} = val)`)
    .addAttribute(':typed', typedPath)
    .addAttribute('@update:typed', `val => (${typedPath} = val)`)
    .addAttribute('@entered', `val => (action('DateTimeEntry', { val, dataPath: '${dataPath}', resetDataPaths: ${reset} })${fetch})`)
}
