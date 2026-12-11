const applyTooltip = require('./apply-tooltip')

module.exports = function ({ source, title, tooltip, icon, subtitle }) {
  if (!icon && !title && !subtitle && !tooltip) {
    return
  }

  const labelDiv = source
    .addChildTag('div')

  const span = labelDiv
    .addChildTag('div')

  let tooltipSource = span

  if (icon) {
    tooltipSource = span
      .addChildTag('q-icon')
      .addAttribute('name', icon)
      .addAttribute('size', '28px')
      .addAttribute('class', 'q-mr-sm')
  }

  if (title) {
    tooltipSource = span
      .addChildTag('span')
      .addAttribute('class', 'form-label')
      .content(title)
  }

  if (subtitle) {
    // form-hint: one style for hints, set by the host app's design tokens
    labelDiv
      .addChildTag('div')
      .content(subtitle)
      .addAttribute('class', 'form-hint')
  }

  if (tooltip) {
    applyTooltip({ source: tooltipSource, tooltip })
  }
}
