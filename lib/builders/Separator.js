const ComponentBuilder = require('./../utils/Component-builder')
const applyElementLayout = require('./../utils/apply-element-layout')
const applyComponentId = require('./../utils/apply-component-id')

module.exports = function (definition, options) {
  const builder = new ComponentBuilder(definition)

  builder.addTag('q-separator').addAttribute('class', 'q-my-md')

  applyElementLayout(definition, builder.rootTags[0])
  applyComponentId(builder.rootTags[0], definition.id)

  return builder.compile()
}
