const ComponentBuilder = require('./../utils/Component-builder')
const applySpacing = require('./../utils/apply-spacing')
const { colour } = require('./../utils/color-reference')

module.exports = function (definition, options) {
  const {
    icon,
    color,
    spacing
  } = definition

  const builder = new ComponentBuilder(definition)

  const div = builder.addTag('div')
  const chip = div
    .addChildTag('q-icon')
    .addAttribute('name', icon)
    .addAttribute('style', 'font-size: 2rem;')

  if (colour(color)) chip.addAttribute('color', colour(color))

  applySpacing({ spacing, source: div })

  return builder.compile()
}
