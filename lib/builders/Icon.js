const ComponentBuilder = require('./../utils/Component-builder')
const applySpacing = require('./../utils/apply-spacing')
const { colour } = require('./../utils/color-reference')

// Icon sizes (sc-34765). default is the size every Icon had before size was added
const SIZES = {
  small: '20px',
  default: '32px',
  large: '48px',
  extraLarge: '64px'
}

// altText: what the icon means, so screen readers say it. Without it the icon is decorative
// (its meaning is in the text beside it) and screen readers skip it.
module.exports = function (definition, options) {
  const {
    icon,
    color,
    size,
    altText,
    spacing
  } = definition

  const builder = new ComponentBuilder(definition)

  const div = builder.addTag('div')
  const ele = div
    .addChildTag('q-icon')
    .addAttribute('name', icon)
    .addAttribute('size', SIZES[size] || SIZES.default)

  if (colour(color)) ele.addAttribute('color', colour(color))

  if (altText) {
    ele
      .addAttribute('role', 'img')
      .addAttribute('aria-label', altText)
  } else {
    ele.addAttribute('aria-hidden', 'true')
  }

  applySpacing({ spacing, source: div })

  return builder.compile()
}

module.exports.SIZES = SIZES
