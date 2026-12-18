// Error summary (sc-34877), GOV.UK style: "There is a problem" at the top of the card, with a link to
// each field in error, in card order. It shows after a submit that failed validation (the host sets
// invalidFields), and each line goes as its field is put right.
//
// The host app provides:
// - fieldErrorMessage(id, field): the message for the field's current error, as above the input
// - focusField(id): scroll to the field and put focus in it
// - styles for error-summary, error-summary__title and error-summary__list
// After a failed submit the host focuses #cardscript-error-summary, so screen readers announce it.

const SUMMARY_ID = 'cardscript-error-summary'

// shownWhen: { id: [conditions] } for fields behind showWhen (see shown-when.js). A field is only
// listed while all its conditions are true, so the summary never links to a field that isn't shown.
module.exports = function errorSummary (fields, shownWhen = {}) {
  const list = toAttribute(fields.map(({ id, title, ask }) => ({ id, title, ask, prefix: summaryPrefix(title) })))
  const shown = shownCheck(fields, shownWhen)
  const inError = `${shown}v$.data[f.id] && v$.data[f.id].$error`

  return [
    `<div v-if="invalidFields && Object.keys(invalidFields).length > 0 && ${list}.some(f => ${inError})" id="${SUMMARY_ID}" class="error-summary" tabindex="-1">`,
    '<div role="alert">',
    `<h2 id="${SUMMARY_ID}-title" class="error-summary__title">There is a problem</h2>`,
    '<ul class="error-summary__list">',
    `<template v-for="f in ${list}" :key="f.id">`,
    `<li v-if="${inError}"><a :href="'#cardscript-input-' + f.id" @click.prevent="focusField(f.id)">{{ f.prefix }}{{ fieldErrorMessage(f.id, f) }}</a></li>`,
    '</template>',
    '</ul>',
    '</div>',
    '</div>'
  ].join('')
}

module.exports.SUMMARY_ID = SUMMARY_ID

// Messages name the field ("Enter name"), so most need nothing before them. A question
// can't go inside a message, so it goes before it: "Is the building occupied? Select an answer"
function summaryPrefix (title) {
  const t = typeof title === 'string' ? title.trim() : ''
  return t.endsWith('?') ? `${t} ` : ''
}

// "({ b: !!((data.a === 'YES')) })[f.id] !== false && ", or '' when no field has conditions
function shownCheck (fields, shownWhen) {
  const entries = fields
    .filter(({ id }) => Array.isArray(shownWhen[id]) && shownWhen[id].length)
    .map(({ id }) => `${JSON.stringify(id)}: !!(${shownWhen[id].map(c => `(${c})`).join(' && ')})`)
  if (!entries.length) return ''
  return toAttributeText(`({ ${entries.join(', ')} })[f.id] !== false`) + ' && '
}

function toAttributeText (text) {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

// JSON is valid JavaScript; escape it so it can sit inside a double-quoted attribute.
function toAttribute (obj) {
  return toAttributeText(JSON.stringify(obj))
}
