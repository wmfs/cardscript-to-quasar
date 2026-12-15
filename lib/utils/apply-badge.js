const { fill, tint, line } = require('./color-reference')

// Badges take colour or color
module.exports = function applyBadge ({ source, colour, color, icon, text, showWhen, outline, floating }) {
  const badgeColour = colour || color
  const tag = floating ? 'q-badge' : 'q-chip'

  const badge = source
    .addChildTag(tag)
    .addAttribute('class', 'q-mx-xs')

  if (!floating) {
    // Status tag: pill, bold, compact (sc-35342)
    badge.addAttribute('class', 'status-tag')
  } else {
    badge.addAttribute('size', 'sm')
  }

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
      // Status tag: tint background, same-hue dark text
      badge.addAttribute('class', tint(badgeColour))
    }
  } else if (outline) {
    badge.addAttribute('outline', null)
  } else if (!floating) {
    // No colour: neutral tag
    badge.addAttribute('class', tint('grey'))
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
