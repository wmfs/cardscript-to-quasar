const ComponentBuilder = require('./../utils/Component-builder')
const Tag = require('./Tag')
const { spaceClass } = require('./../utils/spacing-scale')

// Several tags in one row, wrapping onto the next line when there's no room (sc-34765).
// Each tag has even space all round, so the gap is the same across and down.
// spacing: space above and below the group, from the spacing scale.
module.exports = function (definition, options) {
  const { tags, spacing } = definition

  const builder = new ComponentBuilder(definition)

  const group = builder
    .addTag('div')
    .addAttribute('class', 'tag-group row items-center')

  if (spacing !== undefined && spacing !== null) group.addAttribute('class', spaceClass('my', spacing))

  for (const tag of Array.isArray(tags) ? tags : []) {
    if (!tag || !tag.text) continue
    // Only the attributes a tag in a group has: no type or spacing of its own
    const { text, colour, icon, showWhen } = tag
    group.addRaw(Tag({ type: 'Tag', text, colour, icon, showWhen }, options))
  }

  return builder.compile()
}
