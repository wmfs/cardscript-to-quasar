const ComponentBuilder = require('./../utils/Component-builder')
const { tint, line } = require('./../utils/color-reference')
const { spaceClass } = require('./../utils/spacing-scale')

// A status tag (sc-34765): pill, bold, tint background with same-hue dark text,
// grey when no colour is set (sc-35342). Outlined 8px chips are for things you can click
// (filters, choices), so a Tag is plain text, not a q-chip, and has no tooltip: the tooltip
// repeated the text, so screen readers heard it twice.
// outline: a border and text in the colour, no fill (sc-35116), e.g. a tag on a tinted row.
// options.flush: no space either side, for a tag in a line of text (see spacingClasses)
module.exports = function (definition, options) {
  const { color, icon, text, outline } = definition

  const builder = new ComponentBuilder(definition)

  const tag = builder
    .addTag('span')
    .addAttribute('class', spacingClasses(definition, options))
    .addAttribute('class', colourClasses(color, outline))

  // The text says what the tag means, so the icon is decorative
  if (icon) {
    tag
      .addChildTag('q-icon')
      .addAttribute('name', icon)
      .addAttribute('aria-hidden', 'true')
  }

  tag.addChildTag('span').content(text)

  return builder.compile()
}

function colourClasses (color, outline) {
  if (outline) return `status-tag status-tag--outline text-${line(color) || line('grey')}`
  return `status-tag ${tint(color) || tint('grey')}`
}

// Even space around tags, so a row of them (or a TagGroup) wraps with the same gap across and down.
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
