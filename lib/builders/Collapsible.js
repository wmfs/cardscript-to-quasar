const { tint } = require('./../utils/color-reference')

module.exports = function (definition, options) {
  const { title, subtitle, badge, badgeColor, showWhen } = definition

  let template = `<q-expansion-item ${showWhen ? `v-if="${showWhen}"` : ''} expand-icon="keyboard_arrow_right" expanded-icon="keyboard_arrow_down" switch-toggle-side>`
  template += '<template v-slot:header>'
  template += '<q-item-section>'
  template += `<q-item-label>${title}</q-item-label>`

  if (badge) {
    // Status tag: pill, tint background, same-hue dark text (sc-35342)
    template += `<q-item-label><q-badge class="status-tag ${tint(badgeColor) || tint('accent')}">${badge}</q-badge></q-item-label>`
  }

  if (subtitle) {
    const subtitles = Array.isArray(subtitle) ? subtitle : [subtitle]

    subtitles.forEach(st => {
      template += `<q-item-label caption>${st}</q-item-label>`
    })
  }

  template += '</q-item-section>'

  template += '</template><q-card class="collapsible-container"><q-card-section>'

  return template
}
