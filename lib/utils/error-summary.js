// Error summary (sc-34877), GOV.UK style: "There is a problem" at the top of the card, with a link to
// each field in error, in card order. It shows after a submit that failed validation (the host sets
// invalidFields), and each line goes as its field is put right.
//
// The host app provides:
// - fieldErrorMessage(id): the message for the field's current error
// - focusField(id): scroll to the field and put focus in it
// - styles for error-summary, error-summary__title and error-summary__list
// After a failed submit the host focuses #cardscript-error-summary, so screen readers announce it.

const SUMMARY_ID = 'cardscript-error-summary'

module.exports = function errorSummary (fields) {
  const list = toAttribute(fields.map(({ id, title }) => ({ id, prefix: summaryPrefix(title) })))
  const inError = 'v$.data[f.id] && v$.data[f.id].$error'

  return [
    `<div v-if="invalidFields && Object.keys(invalidFields).length > 0 && ${list}.some(f => ${inError})" id="${SUMMARY_ID}" class="error-summary" tabindex="-1">`,
    '<div role="alert">',
    `<h2 id="${SUMMARY_ID}-title" class="error-summary__title">There is a problem</h2>`,
    '<ul class="error-summary__list">',
    `<template v-for="f in ${list}" :key="f.id">`,
    `<li v-if="${inError}"><a :href="'#cardscript-input-' + f.id" @click.prevent="focusField(f.id)">{{ f.prefix }}{{ fieldErrorMessage(f.id) }}</a></li>`,
    '</template>',
    '</ul>',
    '</div>',
    '</div>'
  ].join('')
}

module.exports.SUMMARY_ID = SUMMARY_ID

// The field's title before its message, so a generic message still says which field:
// "Email: Enter a valid email." or "What is your name? This field is required."
function summaryPrefix (title) {
  if (typeof title !== 'string' || title.trim() === '') return ''
  const t = title.trim()
  return /[?:]$/.test(t) ? `${t} ` : `${t}: `
}

// JSON is valid JavaScript; escape it so it can sit inside a double-quoted attribute.
function toAttribute (obj) {
  return JSON.stringify(obj)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
}
