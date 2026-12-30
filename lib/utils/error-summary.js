// Error summary (sc-34877), GOV.UK style: "There is a problem" at the top of the card, with a link to
// each field in error, in card order. It shows after a submit that failed validation (the host sets
// invalidFields), and each line goes as its field is put right.
//
// The host app provides:
// - fieldErrorMessage(id, field): the message for the field's current error, as above the input
// - focusField(id): scroll to the field and put focus in it
// - styles for error-summary, error-summary__title and error-summary__list
// After a failed submit the host focuses #cardscript-error-summary, so screen readers announce it.

const { hasTemplate, titleExpression } = require('./title-expression')

const SUMMARY_ID = 'cardscript-error-summary'

const QUESTION = /\?(\s|$)|^(are|is|was|were|do|does|did|has|have|had|can|could|will|would|should|what|which|who|why|how|when|where)\s/i

// shownWhen: { id: [conditions] } for fields behind showWhen, from visibility.shownWhen in cardscript-schema.
// A field is only listed while all its conditions are true, so the summary never links to one that isn't shown.
module.exports = function errorSummary (fields, shownWhen = {}) {
  const list = toAttributeText(`[${fields.map(summaryField).join(',')}]`)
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

// Problem count for the left of the card's action bar (sc-35216), e.g. "3 problems  Go to next".
// The bar stays on screen on long forms, so the count stays in view while the user works down
// the card, after the summary at the top has scrolled away. Same fields and rules as the summary,
// including showWhen, so it shows and counts down with it and never counts a hidden field. The link goes to the first field still in error: the next
// one to put right. No live region: the summary already announces the problems.
module.exports.problemCount = function problemCount (fields, shownWhen = {}) {
  // Field ids are v$ keys, in single quotes. Escaped anyway, so no id can break the template:
  // for the JS string (\ and '), then for the attribute it sits in (&, < and ")
  const ids = `[${fields.map(f => `'${escapeId(f.id)}'`).join(',')}]`

  // One-item v-for: works out the fields in error once, as "problems", for the count and the link
  const shown = shownCheck(fields, shownWhen, 'id')

  return [
    `<template v-for="problems in [${ids}.filter(id => ${shown}v$.data[id] && v$.data[id].$error)]" :key="'problems'">`,
    '<div v-if="invalidFields && Object.keys(invalidFields).length > 0 && problems.length > 0" class="card-actions__problems">',
    `<a href="#${SUMMARY_ID}" @click.prevent="focusField(problems[0])">`,
    '<q-icon name="error" aria-hidden="true"/>',
    "<span>{{ problems.length === 1 ? '1 problem' : problems.length + ' problems' }}</span>",
    '<span class="card-actions__problems-next">Go to next</span>',
    '</a>',
    '</div>',
    '</template>'
  ].join('')
}

// One field in the list, as JavaScript. A title with templates is worked out by a getter, so only
// when its message shows: the data it uses may not be there while the field is hidden.
function summaryField ({ id, title, ask }) {
  if (!hasTemplate(title)) return JSON.stringify({ id, title, ask, prefix: summaryPrefix(title) })
  return `{"id":${JSON.stringify(id)},"ask":${JSON.stringify(ask)},` +
    `get title () { return ${titleExpression(title)} },` +
    `get prefix () { const t = this.title.trim(); return ${QUESTION}.test(t) ? t + ' ' : '' }}`
}

// Messages name the field ("Enter name"), so most need nothing before them. A question
// can't go inside a message, so it goes before it: "Is the building occupied? Select an answer"
// Not all questions end in a question mark: "Are you raising this on behalf of:", "Any pets? (e.g. dogs)"
// The host app uses the same rule to say "Select an answer", not "Select are you raising..."
function summaryPrefix (title) {
  const t = typeof title === 'string' ? title.trim() : ''
  return QUESTION.test(t) ? `${t} ` : ''
}

// "({ b: !!((data.a === 'YES')) })[f.id] !== false && ", or '' when no field has conditions
// key: the expression for the field's id where the check is used
function shownCheck (fields, shownWhen, key = 'f.id') {
  const entries = fields
    .filter(({ id }) => Array.isArray(shownWhen[id]) && shownWhen[id].length)
    .map(({ id }) => `${JSON.stringify(id)}: !!(${shownWhen[id].map(c => `(${c})`).join(' && ')})`)
  if (!entries.length) return ''
  return toAttributeText(`({ ${entries.join(', ')} })[${key}] !== false`) + ' && '
}

// Escapes JavaScript so it can sit inside a double-quoted attribute
function toAttributeText (text) {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

function escapeId (id) {
  return String(id)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;')
}
