const ComponentBuilder = require('./../utils/Component-builder')
const { tint } = require('./../utils/color-reference')
const { spaceClass } = require('./../utils/spacing-scale')

module.exports = function (definition, options) {
  const builder = new ComponentBuilder(definition)

  if (definition.style === 'badge') {
    return badgeBuilder(builder, definition, options)
  }

  return chipBuilder(builder, definition, options)
}

function chipBuilder (builder, definition, options) {
  const {
    icon,
    text
  } = definition

  const chip = builder
    .addTag('q-chip')
    .addAttribute('class', spacingClasses(definition, options))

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

function badgeBuilder (builder, definition, options) {
  const {
    icon,
    text
  } = definition

  const badge = builder
    .addTag('q-badge')
    .addAttribute('multi-line', null)
    .addAttribute('class', spacingClasses(definition, options))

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
// spacing (from the spacing scale) sets the space above and below instead.
// flush: no space either side, for a tag in a line of text (an input's tag, sc-35359): the space
// before it separates it from the text, and when it wraps it lines up with the text's left edge.
// With spacing too, spacing still sets above and below and flush still takes away the sides
// (an input's tag never has spacing: it's dropped, see apply-form-field)
function spacingClasses ({ spacing }, options) {
  const mx = spaceClass('mx', options && options.flush ? 'none' : 'small')
  if (spacing === undefined || spacing === null) {
    return options && options.flush ? `${spaceClass('my', 'small')} ${mx}` : spaceClass('ma', 'small')
  }
  return `${spaceClass('my', spacing)} ${mx}`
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
