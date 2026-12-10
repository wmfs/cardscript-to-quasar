const ComponentBuilder = require('./../utils/Component-builder')
const applyElementLayout = require('./../utils/apply-element-layout')
const applyComponentId = require('./../utils/apply-component-id')

module.exports = function (definition, options) {
  const builder = new ComponentBuilder(definition, { disableShowWhen: true })
  const div = builder.addTag('div', { includeClosingTag: false })

  applyElementLayout(definition, div)
  applyComponentId(div, definition.id)

  return builder.compile()
}
