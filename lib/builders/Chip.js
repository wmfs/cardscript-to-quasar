const ComponentBuilder = require('./../utils/Component-builder')
const { tint } = require('./../utils/color-reference')
const { spaceClass } = require('./../utils/spacing-scale')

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
    .addAttribute('class', spacingClasses(definition))

  if (icon) {
    chip.addAttribute('icon', icon)
  }

  if (text) {
    chip.content(text)

    chip
      .addChildTag('q-tooltip')
      .content(text)
  }

  applyColours(chip, definition)

  return builder.compile()
}

function badgeBuilder (builder, definition) {
  const {
    icon,
    text
  } = definition

  const badge = builder
    .addTag('q-badge')
    .addAttribute('multi-line', null)
    .addAttribute('class', spacingClasses(definition))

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

// Even space around tags, so a row of them wraps with the same gap across and down.
// spacing (from the spacing scale) sets the space above and below instead
function spacingClasses ({ spacing }) {
  if (spacing === undefined || spacing === null) return spaceClass('ma', 'small')
  return `${spaceClass('my', spacing)} ${spaceClass('mx', 'small')}`
}

// A Chip shows a status, so chip and badge styles are both status tags: pill, bold,
// tint background with same-hue dark text, neutral when no colour is set (sc-35342).
// Outlined 8px chips are kept for things you can click (filters, choices)
function applyColours (ele, definition) {
  const {
    color
  } = definition

  ele.addAttribute('class', `status-tag ${tint(color) || tint('grey')}`)
}
