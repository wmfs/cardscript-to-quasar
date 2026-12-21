// Lookups (sc-35263). An Action.ApiLookup with an `id` and `ctxPaths` is a lookup: it keeps its search state
// in data.<id> (results, summary.totalHits, pagination, loading, searched). Its search fields are ordinary
// inputs anywhere in the card; Pagination, List and Table name the lookup with `lookup: '<id>'`.

const { hostRequest } = require('./host-request')

function isLookup (definition) {
  return !!definition && definition.type === 'Action.ApiLookup' && !!definition.id && !!definition.ctxPaths
}

// Every lookup and input in the card, by id, so other elements can refer to them
function scanCard (cardscript) {
  const lookups = {}
  const inputs = {}

  const walk = node => {
    if (Array.isArray(node)) return node.forEach(walk)
    if (!node || typeof node !== 'object') return

    if (isLookup(node)) lookups[node.id] = node
    if (typeof node.type === 'string' && node.type.startsWith('Input.') && node.id) inputs[node.id] = node

    Object.values(node).forEach(walk)
  }

  walk(cardscript)
  return { lookups, inputs }
}

// What the host app needs to run the lookup
function lookupConfig (definition) {
  const { id, stateMachineName, input, ctxPaths, resultsPerPage, sendLocation, validateInputs } = definition
  const config = { id, stateMachineName, input: input || {}, ctxPaths }

  if (resultsPerPage) config.resultsPerPage = resultsPerPage
  if (sendLocation === true) config.sendLocation = true
  if (Array.isArray(validateInputs) && validateInputs.length) config.validateInputs = validateInputs

  return config
}

// from: 'Action.ApiLookup' (a new search, from page 1) or 'Pagination' (the page in data.<id>.pagination.page)
function lookupRequest (definition, from) {
  return hostRequest({ type: 'fetch', from, lookup: lookupConfig(definition) })
}

// The search state a lookup starts with
function initialState (definition) {
  return {
    results: [],
    summary: { totalHits: 0 },
    pagination: { page: 1, offset: 0, limit: definition.resultsPerPage || null, totalPages: 0 },
    loading: false,
    searched: false
  }
}

// Search fields: the inputs the lookup reads ("$.status" in its input)
function searchFieldIds (definition) {
  return Object.values(definition.input || {})
    .filter(value => typeof value === 'string' && value.startsWith('$.'))
    .map(value => value.slice(2).split('.')[0])
}

// [dataPath, value] pairs that put the search fields and results back as they started
function clearDataPaths (definition, inputs = {}) {
  const pairs = []

  for (const id of [...new Set(searchFieldIds(definition))]) {
    const input = inputs[id] || {}
    const value = typeof input.value === 'string' && input.value.startsWith('$') ? null : input.value
    pairs.push([`data.${id}`, value === undefined ? null : value])

    if (input.type === 'Input.Date' && input.theme === 'GDS') {
      pairs.push([`data.${id}_$DATE`, { date: null, month: null, year: null }])
    }
  }

  pairs.push([`data.${definition.id}`, initialState(definition)])

  return pairs
}

module.exports = { isLookup, scanCard, lookupConfig, lookupRequest, initialState, searchFieldIds, clearDataPaths }
