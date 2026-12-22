// Results of a lookup (sc-35263), for a List or Table with `lookup: '<Action.Execute id>'`.
// Reads data.<id>.results unless the element gives an arrayPath. Above the results: a count, or
// "No results" (or the element's notFoundText). Results the card starts with (e.g. from its init data) show too.
// The host app scrolls to and focuses this block after a
// search (id lookupResults<id>), and the count is a live region so screen readers hear it.

const cardListTracker = require('./card-list-tracker')

function applyLookupResults (parent, definition, options = {}) {
  const { lookup, notFoundText } = definition
  if (!lookup) return parent
  if (cardListTracker.insideACardList()) {
    throw new Error(`${definition.type} lookup '${lookup}' can't be inside a CardList`)
  }
  if (options.lookups && !options.lookups[lookup]) {
    throw new Error(`${definition.type} lookup '${lookup}' is not an Action.Execute with an id and ctxPaths in this card`)
  }

  const state = `data.${lookup}`
  if (!definition.arrayPath) definition.arrayPath = `${state}.results`

  const results = definition.arrayPath
  const length = `(${results} || []).length`
  // Results put in before any search may come without a total
  const total = `(${state}.summary.totalHits || ${length})`
  const shown = `(${state}.searched || ${length} > 0) && !${state}.loading`
  const offset = `(${state}.pagination.offset || 0)`
  const noResults = (notFoundText || 'No results').replace(/'/g, '\\\'')

  const count = [
    `${total} === 0 ? '${noResults}'`,
    `: ${total} > ${length}`,
    `? 'Showing ' + (${offset} + 1) + ' to ' + (${offset} + ${length}) + ' of ' + ${total} + ' results'`,
    `: ${total} + (${total} === 1 ? ' result' : ' results')`
  ].join(' ')

  const block = parent
    .addChildTag('div')
    .addAttribute('id', `lookupResults${lookup}`)
    .addAttribute('tabindex', '-1')
    .addAttribute('class', 'cardscript-lookup-results')
    .addAttribute('style', 'outline: none')

  block
    .addChildTag('div')
    .addAttribute('role', 'status')
    .addAttribute('class', 'text-body1 text-weight-medium q-mb-sm')
    .addChildTag('template')
    .addAttribute('v-if', shown)
    .content(`{{ ${count} }}`)

  return block
    .addChildTag('div')
    .addAttribute('v-if', `${length} > 0`)
}

module.exports = applyLookupResults
