const applyTooltip = require('./apply-tooltip')

// Title, icon, tooltip and hint for elements that aren't a single input (tables, sliders, uploads...).
// Same markup and classes as the label and hint in apply-form-field.js (sc-34877).
module.exports = function ({ source, title, tooltip, icon, subtitle }) {
  if (!icon && !title && !subtitle && !tooltip) {
    return
  }

  const labelDiv = source
    .addChildTag('div')

  if (icon || title || tooltip) {
    const labelRow = labelDiv
      .addChildTag('div')
      .addAttribute('class', 'form-label-row')

    if (icon) {
      labelRow
        .addChildTag('q-icon')
        .addAttribute('name', icon)
        .addAttribute('size', '28px')
        .addAttribute('class', 'q-mr-sm')
        .addAttribute('aria-hidden', 'true')
    }

    if (title) {
      labelRow
        .addChildTag('span')
        .addAttribute('class', 'form-label')
        .content(title)
    }

    if (tooltip) {
      applyTooltip({ source: labelRow, tooltip })
    }
  }

  if (subtitle) {
    // form-hint: one style for hints, set by the host app's design tokens
    labelDiv
      .addChildTag('div')
      .content(subtitle)
      .addAttribute('class', 'form-hint')
  }
}
