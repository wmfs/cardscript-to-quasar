const { tagsTemplate } = require('./../utils/apply-tags')

module.exports = function (definition, options) {
  const { title, subtitle, badge, showWhen } = definition

  let template = `<q-expansion-item ${showWhen ? `v-if="${showWhen}"` : ''} expand-icon="keyboard_arrow_right" expanded-icon="keyboard_arrow_down" switch-toggle-side>`
  template += '<template v-slot:header>'
  template += '<q-item-section>'
  // badge: a list of tags beside the title, like a List's (sc-35436)
  template += `<q-item-label>${title}${tagsTemplate(badge)}</q-item-label>`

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
