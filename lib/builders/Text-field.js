// Input.Text: single line, several lines (isMultiline), a WYSIWYG editor, or, with style,
// a telephone number or email address (sc-34883: Input.Email, Input.TelephoneNumber and
// Input.Name were merged into it).
const ComponentBuilder = require('./../utils/Component-builder')
const applySpacing = require('./../utils/apply-spacing')
const applySeparator = require('./../utils/apply-separator')
const { applyFormField, applyInputAttributes, fieldIds } = require('./../utils/apply-form-field')
const applyComponentId = require('./../utils/apply-component-id')
const { inspect } = require('../utils/local-util')

// style → the input's type, so phones show the right keyboard. Browsers don't spell-check them.
const STYLES = { tel: 'tel', email: 'email' }

// HTML autocomplete values are words, spaces and hyphens: anything else could break the template
const AUTOCOMPLETE = /^[a-z0-9 -]+$/i

module.exports = function TextField (definition) {
  const {
    id,
    placeholder,
    spacing,
    separator,
    editor,
    icon,
    title,
    tooltip,
    mask,
    fillMask,
    subtitle,
    width,
    autocomplete
  } = definition

  const builder = new ComponentBuilder(definition)

  const div = builder.addTag('div')

  applyComponentId(div, id)

  applyFormField({ source: div, id, title, icon, tooltip, tag: definition.tag, subtitle, labelFor: !editor })

  let input
  if (editor) {
    input = div.addChildTag('q-editor') // TODO: has this changed?
  } else {
    input = div.addChildTag('q-input')

    if (mask) {
      input.addAttribute('mask', mask)

      if (fillMask === 'true' || fillMask === true) {
        input.addAttribute(':fill-mask', true)
      } else if (fillMask) {
        input.addAttribute('fill-mask', fillMask)
      }
    }
  }

  if (placeholder) input.addAttribute('placeholder', placeholder)

  input.bindToModel(definition)
  input.addAttribute(':dense', true)

  // Long text: a textarea about 5 rows high that grows as you type (GOV.UK textarea).
  // Single-line text stays an <input>, so Enter doesn't add new lines.
  const isMultiline = definition.isMultiline
  if (isMultiline && !editor) {
    input.addAttribute('type', 'textarea')
    input.addAttribute('autogrow', null)
    input.addAttribute('class', 'input-multiline')
  }

  // style only applies to a single line of plain text
  const inputType = !editor && !isMultiline ? STYLES[definition.style] : undefined
  if (inputType) {
    input.addAttribute('type', inputType)
    input.addAttribute('spellcheck', 'false')
  }

  if (!editor && typeof autocomplete === 'string' && AUTOCOMPLETE.test(autocomplete.trim())) {
    input.addAttribute('autocomplete', autocomplete.trim())
  }

  const count = editor ? null : characterCount(definition, input)

  if (!editor) applyInputAttributes(input, { id, subtitle, width, describedBy: count ? [count.hintId] : [] })
  if (count) count.apply(div)
  applySpacing({ spacing, source: div })
  applySeparator({ separator, source: div })
  onTextInput(input, definition)

  return builder.compile()
}

// GOV.UK character count, when maxLength is set: under the input, "You have 20 characters
// remaining", or "You have 3 characters too many" (in the error colour). The user can type past
// the limit; the maxLength check (cardscript-to-vuelidate) stops it being saved.
// Screen readers: the limit is read with the input ("You can enter up to 200 characters"), and the
// count is announced in a live region once a quarter or less of the limit is left, so it isn't
// read out on every key press. The visible count is hidden from them, so it isn't read twice.
function characterCount (definition, input) {
  const max = Number(definition.maxLength)
  if (!definition.id || !Number.isInteger(max) || max < 1) return null

  const { inputId } = fieldIds(definition.id)
  const hintId = `${inputId}-count-hint`
  const value = `${input.getDataPath()}.${definition.id}`
  const remaining = `(${max} - String(${value} == null ? '' : ${value}).length)`
  const plural = n => `(${n} === 1 ? ' character' : ' characters')`
  // 0 > r rather than r < 0: a < in the template would read as the start of a tag
  const message = `(0 > ${remaining} ? 'You have ' + (-${remaining}) + ${plural(`-${remaining}`)} + ' too many' : 'You have ' + ${remaining} + ${plural(remaining)} + ' remaining')`
  const announceFrom = Math.floor(max / 4)

  return {
    hintId,
    apply (div) {
      div
        .addChildTag('div')
        .addAttribute('id', hintId)
        .addAttribute('class', 'visually-hidden')
        .content(`You can enter up to ${max} characters`)

      div
        .addChildTag('div')
        .addAttribute('class', 'form-character-count')
        .addAttribute(':class', `{ 'form-character-count--error': 0 > ${remaining} }`)
        .addAttribute('aria-hidden', 'true')
        .content(`{{ ${message} }}`)

      div
        .addChildTag('div')
        .addAttribute('class', 'visually-hidden')
        .addAttribute('aria-live', 'polite')
        .content(`{{ ${announceFrom} >= ${remaining} ? ${message} : '' }}`)
    }
  }
}

function onTextInput (element, definition) {
  const {
    id,
    onChangeResetDataPaths: resetDataPaths
  } = definition

  const dataPath = element.getDataPath() + '.' + id

  element.addAttribute('@update:model-value', `val => action('TextInput', { val, dataPath: '${dataPath}', resetDataPaths: ${Array.isArray(resetDataPaths) && resetDataPaths.length > 0 ? inspect(resetDataPaths) : null} })`)
}
