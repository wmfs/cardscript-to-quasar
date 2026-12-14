const { fill } = require('./color-reference')

module.exports = function applyAvatar ({ source, color, icon }) {
  const { color: colorToUse, textColor } = fill(color) || {}

  const avatar = source
    .addChildTag('q-avatar')
    .addAttribute('icon', icon)
    .addAttribute('size', 'sm')

  if (colorToUse) avatar.addAttribute('color', colorToUse)
  if (textColor) avatar.addAttribute('text-color', textColor)
}
