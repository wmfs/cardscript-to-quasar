const ComponentBuilder = require('./../utils/Component-builder')
const applyElementLayout = require('./../utils/apply-element-layout')
const applyComponentId = require('./../utils/apply-component-id')

module.exports = function (definition, options) {
  const {
    showWhen,
    actionStyle = 'list',
    horizontalAlignment,
    title
  } = definition

  const builder = new ComponentBuilder(definition, { disableShowWhen: true })
  const div = builder.addTag('div', { includeClosingTag: false })

  if (actionStyle === 'buttons') {
    if (showWhen) {
      div.addAttribute('v-if', showWhen)
    }

    // Buttons to the right or centre, e.g. a search button under its fields (sc-35263)
    const justify = { center: 'justify-center', right: 'justify-end' }[horizontalAlignment]
    if (justify) div.addAttribute('class', `row ${justify}`)
  } else if (actionStyle === 'list' || actionStyle === 'dropdown') {
    // spacing is applied to the root by applyElementLayout, like every other element
    const classes = ['link-item', 'q-pa-none']

    let parent = div

    if (actionStyle === 'dropdown') {
      parent = div
        .addChildTag('q-btn-dropdown', { includeClosingTag: false })
        .addAttribute('auto-close', null)
        .addAttribute('color', 'brand')
        .addAttribute('no-icon-animation', null)
        .addAttribute('no-caps', null)
        .addAttribute('unelevated', null)
        .addAttribute('dropdown-icon', 'more_vert')

      // parent.addAttribute('class', classes.join(' '))

      if (title) {
        parent.addAttribute('label', title)
      } else {
        parent.addAttribute('rounded', null)
        parent.addAttribute('dense', null)
      }

      if (showWhen) {
        parent.addAttribute('v-if', showWhen)
      }
    }

    const listGroup = parent.addChildTag('q-list', { includeClosingTag: false })

    // listGroup.addAttribute('no-border', null)

    if (actionStyle === 'list') {
      listGroup.addAttribute('class', classes.join(' '))

      if (showWhen) {
        listGroup.addAttribute('v-if', showWhen)
      }
    }
  }

  applyElementLayout(definition, builder.rootTags[0])
  applyComponentId(builder.rootTags[0], definition.id)

  return builder.compile()
}
