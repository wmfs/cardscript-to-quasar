const ComponentBuilder = require('./../utils/Component-builder')
const { applyTags } = require('./../utils/apply-tags')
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

  applyTags(group, tags, options)

  return builder.compile()
}
