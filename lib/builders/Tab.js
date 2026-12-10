const ComponentBuilder = require('./../utils/Component-builder')
const applyElementLayout = require('./../utils/apply-element-layout')

module.exports = function (definition, options, idx) {
  const {
    showWhen
  } = definition

  const builder = new ComponentBuilder(definition, { disableShowWhen: true })

  const tabPanel = builder
    .addTag('q-tab-panel', { includeClosingTag: false })
    .addAttribute('name', `tab-${idx}`)

  if (showWhen) tabPanel.addAttribute('v-if', showWhen)

  applyElementLayout(definition, builder.rootTags[0])

  return builder.compile()
}
