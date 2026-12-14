const { fill, tint, line } = require('./color-reference')

// Badges take colour or color
module.exports = function applyBadge ({ source, colour, color, icon, text, showWhen, outline, floating }) {
  const badgeColour = colour || color
  const tag = floating ? 'q-badge' : 'q-chip'

  const badge = source
    .addChildTag(tag)
    .addAttribute('class', 'q-mx-xs')
    .addAttribute('square', null)
    .addAttribute('size', 'sm')

  if (fill(badgeColour)) {
    if (outline) {
      // Outline and text visible on white, light and standard included
      badge.addAttribute('color', line(badgeColour))
      badge.addAttribute('outline', null)
    } else if (floating) {
      // Count badge: solid fill
      badge.addAttribute('color', fill(badgeColour).color)
      badge.addAttribute('text-color', fill(badgeColour).textColor)
    } else {
      // Status tag: tint background, dark text (sc-35033)
      badge.addAttribute('class', tint(badgeColour))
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
