// One layout for every input (sc-34877), GOV.UK style:
// label, hint, error message, then the input, in a form-group with a red bar when it's in error.
//
// The host app provides:
// - styles for form-group, form-group--error, form-label, form-hint, form-error-message,
//   input-width-*, form-character-count(--error) and visually-hidden
// - fieldErrorMessage(id, field): the message for the field's current error. field is
//   { title, ask }: ask says what the user has to do (see askFor), so the message can say
//   "Enter name" or "Select message type"
//
// When validation runs: on submit, and when the user leaves a field they've typed in.
// The message goes as soon as the answer is valid.
const applyTooltip = require('./apply-tooltip')
const tagBuilder = require('./../builders/Tag')
const { tagOnly } = require('./apply-tags')
const messageTitle = require('./message-title')
const { titleExpression } = require('./title-expression')

const WIDTHS = ['postcode', '10', '20']

function fieldIds (id) {
  const inputId = `cardscript-input-${id}`
  return { inputId, hintId: `${inputId}-hint`, errorId: `${inputId}-error`, labelId: `${inputId}-label` }
}

function extraHintId (id, index) {
  return `${fieldIds(id).hintId}-${index + 2}`
}

// What the user has to do to answer the input: the verb in its error message
function askFor (definition = {}) {
  switch (definition.type) {
    case 'Input.ChoiceSet':
    case 'Input.Toggle':
    case 'Input.Map':
      return 'select'
    case 'Input.FileUpload':
      return 'upload'
    case 'Input.Signature':
      return 'sign'
    default:
      return 'enter'
  }
}

function errorCheck (id) {
  return id ? `(v$.data.${id} ? v$.data.${id}.$error : false)` : 'false'
}

// Label, hints and error message, added to source (the element's div).
// labelFor: false when there's no single input to label, e.g. a group of radios.
// legend: the label is the legend of source, which must be a fieldset (radios and checkboxes, sc-34906).
// extraHints: more hint lines after subtitle, e.g. "Select all that apply."
// ask: what the user has to do (see askFor), for the error message.
// tag: a status tag beside the label (sc-35359), e.g. "Missing risk factor". A Tag without
// type or spacing, so it's built by the Tag builder and has the same attributes.
// It goes inside the label, after the text, so it follows the last word even when a long label
// wraps (a separate item in the row ends up at the far right). Screen readers read it as part
// of the label, so they hear it too.
function applyFormField ({ source, id, title, subtitle, icon, tooltip, tag, labelFor = true, legend = false, extraHints = [], ask = 'enter' }) {
  const { inputId, hintId, errorId, labelId } = fieldIds(id)
  const hasError = errorCheck(id)
  const tagTemplate = tag && tag.text ? tagBuilder(tagOnly(tag), { flush: true }) : null

  source.addAttribute('class', 'form-group')
  if (id) source.addAttribute(':class', `{ 'form-group--error': ${hasError} }`)

  if (title || icon || tooltip || tagTemplate) {
    const labelRow = source
      .addChildTag(legend ? 'legend' : 'div')
      .addAttribute('class', 'form-label-row')

    if (icon) {
      labelRow
        .addChildTag('q-icon')
        .addAttribute('name', icon)
        .addAttribute('size', '28px')
        .addAttribute('class', 'q-mr-sm')
        .addAttribute('aria-hidden', 'true')
    }

    if (title) {
      const asLabel = labelFor && id
      const label = labelRow
        .addChildTag(asLabel ? 'label' : 'span')
        .addAttribute('class', 'form-label')
        .content(title)
      if (asLabel) label.addAttribute('for', inputId)
      else if (id) label.addAttribute('id', labelId)
      if (tagTemplate) label.addRaw(` ${tagTemplate}`)
    }

    if (tooltip) applyTooltip({ source: labelRow, tooltip })

    if (tagTemplate && !title) labelRow.addRaw(tagTemplate)
  }

  if (subtitle) {
    source
      .addChildTag('div')
      .addAttribute('id', hintId)
      .addAttribute('class', 'form-hint')
      .content(subtitle)
  }

  for (const [i, hint] of extraHints.entries()) {
    source
      .addChildTag('div')
      .addAttribute('id', id ? extraHintId(id, i) : undefined)
      .addAttribute('class', 'form-hint')
      .content(hint)
  }

  if (id) {
    source
      .addChildTag('p')
      .addAttribute('v-if', hasError)
      .addAttribute('id', errorId)
      .addAttribute('class', 'form-error-message')
      .content(`<span class="visually-hidden">Error: </span>{{ fieldErrorMessage('${id}', { title: ${titleExpression(messageTitle(title))}, ask: '${ask}' }) }}`)
  }

  return { inputId, hasError }
}

// The input itself: bordered (outlined), labelled, described by its hint and error,
// a width if set, and validated when the user leaves it after typing.
// Quasar's own error display isn't used: the message is above the input, from applyFormField.
// describedBy: more ids that always describe the input, e.g. a character count's hint
function applyInputAttributes (input, { id, subtitle, width, outlined = true, labelFor = true, touchOnBlur = outlined, describedBy = [] }) {
  const { inputId, hintId, errorId } = fieldIds(id)

  if (outlined) input.addAttribute('outlined', null)
  input.addAttribute('hide-bottom-space', null)

  if (width !== undefined && WIDTHS.includes(String(width))) {
    input.addAttribute('class', `input-width-${width}`)
  }

  if (!id) return

  const hasError = errorCheck(id)
  if (labelFor) input.addAttribute('for', inputId)
  input.addAttribute(':aria-invalid', `${hasError} ? 'true' : 'false'`)

  const always = [...(subtitle ? [hintId] : []), ...describedBy]
  const withError = [...always, errorId].join(' ')
  input.addAttribute(':aria-describedby', `${hasError} ? '${withError}' : ${always.length ? `'${always.join(' ')}'` : 'undefined'}`)

  if (!touchOnBlur) return
  const v = `v$.data.${id}`
  input.addAttribute('@blur', `${v} && ![null, undefined, ''].includes(${v}.$model) && ${v}.$touch()`)
}

// A fieldset of radios or checkboxes (sc-34906): described by its hints and error message.
// Its name comes from its legend.
function applyFieldsetAttributes (fieldset, { id, subtitle, extraHints = [] }) {
  if (!id) return
  const { hintId, errorId } = fieldIds(id)
  const hints = [...(subtitle ? [hintId] : []), ...extraHints.map((hint, i) => extraHintId(id, i))]
  const withError = [...hints, errorId].join(' ')
  fieldset.addAttribute(':aria-describedby', `${errorCheck(id)} ? '${withError}' : ${hints.length ? `'${hints.join(' ')}'` : 'undefined'}`)
}

// The control slot of a read-only q-field (Date, DateTime): the value as text, in an element the
// label, error summary and screen readers can find. q-field only hands its id to the slot, so
// without this the label's for, and the summary link, point at nothing.
// Use with applyFormField({ labelFor: false }) and applyInputAttributes({ labelFor: false }):
// a label can't name a div, so it's named by aria-labelledby instead, or by fallbackName
// (aria-label) when there's no title and so no label.
function readonlyControl (field, { id, title, subtitle, text, fallbackName }) {
  const { inputId, hintId, errorId, labelId } = fieldIds(id)
  const hasError = errorCheck(id)
  const withError = subtitle ? `${hintId} ${errorId}` : errorId

  const control = field
    .addChildTag('template')
    .addAttribute('v-slot:control', null)
    .addChildTag('div')
    .addAttribute('id', inputId)
    .addAttribute('class', 'self-center full-width no-outline')
    .addAttribute('tabindex', '0')
    .addAttribute('role', 'textbox')
    .addAttribute('aria-readonly', 'true')

  if (title) control.addAttribute('aria-labelledby', labelId)
  else control.addAttribute('aria-label', fallbackName)

  control
    .addAttribute(':aria-invalid', `${hasError} ? 'true' : 'false'`)
    .addAttribute(':aria-describedby', `${hasError} ? '${withError}' : ${subtitle ? `'${hintId}'` : 'undefined'}`)
    .content(text)
}

module.exports = { applyFormField, applyInputAttributes, applyFieldsetAttributes, readonlyControl, fieldIds, errorCheck, askFor, WIDTHS }
