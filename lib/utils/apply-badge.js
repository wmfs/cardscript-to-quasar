const { COLORS, fill, tint, line } = require('./color-reference')

module.exports = function applyBadge ({ source, color, icon, text, showWhen, outline, floating }) {
  const tag = floating ? 'q-badge' : 'q-chip'

  const badge = source
    .addChildTag(tag)
    .addAttribute('class', 'q-mx-xs')
    .addAttribute('square', null)
    .addAttribute('size', 'sm')

  if (color && COLORS[color]) {
    if (outline) {
      // Outline and text visible on white, light and standard included
      badge.addAttribute('color', line(color))
      badge.addAttribute('outline', null)
    } else if (floating) {
      // Count badge: solid fill
      badge.addAttribute('color', fill(color).color)
      badge.addAttribute('text-color', fill(color).textColor)
    } else {
      // Status tag: tint background, dark text (sc-35033)
      badge.addAttribute('class', tint(color))
    }
  } else if (outline) {
    badge.addAttribute('outline', null)
  }
  if (showWhen) badge.addAttribute('v-if', showWhen)

  if (tag === 'q-badge') {
    if (floating) badge.addAttribute('floating', null)
    if (icon) badge.addChildTag('q-icon').addAttribute('name', icon)
  } else if (tag === 'q-chip') {
    if (icon) badge.addAttribute('icon', icon)
  }

  badge.content(text)
}
