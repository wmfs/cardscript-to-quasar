const ComponentBuilder = require('./../utils/Component-builder')
const { COLORS, tint } = require('./../utils/color-reference')

module.exports = function (definition, options) {
  const builder = new ComponentBuilder(definition)

  if (definition.style === 'badge') {
    return badgeBuilder(builder, definition)
  }

  return chipBuilder(builder, definition)
}

function chipBuilder (builder, definition) {
  const {
    icon,
    text
  } = definition

  const chip = builder
    .addTag('q-chip')
    .addAttribute('class', 'q-mt-md q-mr-sm q-mb-none q-ml-none')

  if (icon) {
    chip.addAttribute('icon', icon)
  }

  if (text) {
    chip.content(text)

    chip
      .addChildTag('q-tooltip')
      .content(text)
  }

  applyColours(chip, definition, true)

  return builder.compile()
}

function badgeBuilder (builder, definition) {
  const {
    icon,
    text,
    topSpacing
  } = definition

  const badge = builder
    .addTag('q-badge')
    .addAttribute('multi-line', null)

  let classes = 'q-mr-sm q-mb-none q-ml-none'
  if (!topSpacing || topSpacing === 'medium') {
    classes += ' q-mt-md'
  } else if (topSpacing === 'small') {
    classes += ' q-mt-sm'
  } else if (topSpacing === 'none') {
    classes += ' q-mt-none'
  }
  badge.addAttribute('class', classes)

  if (icon) {
    badge
      .addChildTag('q-icon')
      .addAttribute('name', icon)
  }

  if (text) {
    badge.content(text)
  }

  applyColours(badge, definition)

  return builder.compile()
}

function applyColours (ele, definition, outlined) {
  const {
    color
  } = definition

  // Tint background, dark text. Chips also get the chip outline and 8px corners (sc-35033)
  const classes = []
  if (color && tint(color)) classes.push(tint(color))
  else if (color && COLORS[color]) ele.addAttribute('color', COLORS[color])
  if (outlined) classes.push('chip-outlined')
  if (classes.length) ele.addAttribute('class', classes.join(' '))
}
