// Input.DateRange (sc-34894): a start and an end date in one field, saved as two answers.
//
// The host app provides cardscript-date-range: see "Dates and times" in the README for its props and events.

const ComponentBuilder = require('./../utils/Component-builder')
const applySpacing = require('./../utils/apply-spacing')
const applySeparator = require('./../utils/apply-separator')
const applyComponentId = require('./../utils/apply-component-id')
const { applyFormField, fieldIds, errorCheck } = require('./../utils/apply-form-field')
const { titleExpression } = require('./../utils/title-expression')
const messageTitle = require('./../utils/message-title')
const attribute = require('./../utils/json-attribute')

module.exports = function (definition, options) {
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
    startId,
    endId,
    min,
    max,
    maxDays,
    clearable
  } = definition

  const builder = new ComponentBuilder(definition)
  const div = builder.addTag('div')

  applyComponentId(div, id)
  // It opens with a button, which is named by the question and what's chosen, not by a label
  applyFormField({ source: div, id, title, icon, tooltip, tag, subtitle, labelFor: false })

  const input = div.addChildTag('cardscript-date-range')
  const { inputId, hintId, errorId, labelId } = fieldIds(id)
  const [startPath, endPath] = [startId, endId].map(key => `${input.getDataPath()}.${key}`)
  const hint = subtitle ? hintId : ''

  input
    .addAttribute('for', inputId)
    .addAttribute(':described-by', `${errorCheck(id)} ? '${[hint, errorId].filter(Boolean).join(' ')}' : '${hint}'`)
    // What `dates` needs to know, and nothing the card's data can change
    .addAttribute(':field', attribute({ type, startId, endId, min, max, maxDays }))
    // For limits from other answers
    .addAttribute(':data', 'data')
    .addAttribute(':start', startPath)
    .addAttribute(':end', endPath)
    .addAttribute('@change', `({ start, end }) => { ${startPath} = start; ${endPath} = end }`)
    .addAttribute('@blur', `v$.data.${id} && (${startPath} || ${endPath}) && v$.data.${id}.$touch()`)

  if (title) input.addAttribute('labelled-by', labelId)
  const name = messageTitle(title)
  if (name) input.addAttribute(':label', titleExpression(name).replace(/&/g, '&amp;').replace(/"/g, '&quot;'))
  if (clearable === true) input.addAttribute('clearable', null)

  applySpacing({ spacing, source: div })
  applySeparator({ separator, source: div })

  return builder.compile()
}
