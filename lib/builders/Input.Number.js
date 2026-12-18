const ComponentBuilder = require('./../utils/Component-builder')
const applySpacing = require('./../utils/apply-spacing')
const applySeparator = require('./../utils/apply-separator')
const { applyFormField, applyInputAttributes } = require('./../utils/apply-form-field')
const applyComponentId = require('./../utils/apply-component-id')

module.exports = function (definition, options) {
  const {
    icon,
    max,
    min = 0,
    placeholder,
    spacing,
    separator,
    title,
    subtitle,
    id,
    tooltip,
    prefix,
    disableArrows,
    width
  } = definition

  const builder = new ComponentBuilder(definition)

  const div = builder.addTag('div')

  applyComponentId(div, id)

  applyFormField({ source: div, id, title, icon, tooltip, tag: definition.tag, subtitle })

  const dataPath = `${div.getDataPath(definition)}.${id}`

  const input = div
    .addChildTag('q-input')
    .addAttribute('type', 'number')
    .addAttribute('@update:model-value', `val => ${dataPath} = val === '' ? null : +val`)
    .addAttribute(':model-value', dataPath)
    .addAttribute(':dense', true)

  // .bindToModel(definition, 'number')

  if (prefix) input.addAttribute('prefix', prefix)
  if (placeholder) input.addAttribute('placeholder', placeholder)

  if (min !== undefined) input.addAttribute('min', min)
  if (max !== undefined) input.addAttribute('max', max)

  if (disableArrows) input.addAttribute('class', 'disable-input-number-arrows')

  applyInputAttributes(input, { id, subtitle, width })
  applySpacing({ spacing, source: div })
  applySeparator({ separator, source: div })

  return builder.compile()
}
