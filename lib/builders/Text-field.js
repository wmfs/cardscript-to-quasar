// A helper function for things like Input.Text, Input.Name, Input.Email
const ComponentBuilder = require('./../utils/Component-builder')
const applySpacing = require('./../utils/apply-spacing')
const applySeparator = require('./../utils/apply-separator')
const { applyFormField, applyInputAttributes } = require('./../utils/apply-form-field')
const applyComponentId = require('./../utils/apply-component-id')
const { inspect } = require('../utils/local-util')

// TODO: maxLength, title, style (text, tel, url, email) need support?
module.exports = function TextField (definition, elementOptions, additionalOptions) {
  const {
    id,
    type,
    placeholder,
    spacing,
    separator,
    editor,
    tooltip,
    mask,
    fillMask,
    subtitle,
    width
  } = definition

  const builder = new ComponentBuilder(definition)

  const div = builder.addTag('div')

  applyComponentId(div, id)

  const icon = definition.icon || additionalOptions.icon
  const label = definition.title || additionalOptions.title // || placeholder // TODO: Needs to be better, placeholder as well.
  // const type = definition.type || additionalOptions.type

  applyFormField({ source: div, id, title: label, icon, tooltip, tag: definition.tag, subtitle, labelFor: !editor })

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
  const isMultiline = definition.isMultiline || additionalOptions.isMultiline
  if (isMultiline && !editor) {
    input.addAttribute('type', 'textarea')
    input.addAttribute('autogrow', null)
    input.addAttribute('class', 'input-multiline')
  }

  if (type === 'Input.TelephoneNumber') {
    input.addAttribute('type', 'tel')
    input.addAttribute('min', 0)
    input.addAttribute('class', 'disable-input-number-arrows')
  }

  if (!editor) applyInputAttributes(input, { id, subtitle, width })
  applySpacing({ spacing, source: div })
  applySeparator({ separator, source: div })
  onTextInput(input, definition)

  return builder.compile()
}

function onTextInput (element, definition) {
  const {
    id,
    onChangeResetDataPaths: resetDataPaths
  } = definition

  const dataPath = element.getDataPath() + '.' + id

  element.addAttribute('@update:model-value', `val => action('TextInput', { val, dataPath: '${dataPath}', resetDataPaths: ${Array.isArray(resetDataPaths) && resetDataPaths.length > 0 ? inspect(resetDataPaths) : null} })`)
}
