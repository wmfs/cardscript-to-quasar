const ComponentBuilder = require('./../utils/Component-builder')
const { tint } = require('./../utils/color-reference')
const { spaceClass } = require('./../utils/spacing-scale')

module.exports = function (definition, options) {
  const builder = new ComponentBuilder(definition)

  if (definition.style === 'badge') {
    return badgeBuilder(builder, definition, options)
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

  applyColours(chip, definition, true)

  return builder.compile()
}

function badgeBuilder (builder, definition, options) {
  const {
    icon,
    text
  } = definition

  const badge = builder.addTag('q-badge')

  // A task list status sizes to its text instead, so it never breaks mid-word (sc-35349)
  if (!(options && options.TaskListStatus)) badge.addAttribute('multi-line', null)

  badge.addAttribute('class', spacingClasses(definition))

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

function applyColours (ele, definition, outlined) {
  const {
    color
  } = definition

  // Tint background, dark text. Chips also get the chip outline and 8px corners (sc-35033)
  const classes = []
  if (color && tint(color)) classes.push(tint(color))
  if (outlined) classes.push('chip-outlined')
  if (classes.length) ele.addAttribute('class', classes.join(' '))
}
