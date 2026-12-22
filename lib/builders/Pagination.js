const ComponentBuilder = require('./../utils/Component-builder')
const { hostRequest } = require('./../utils/host-request')
const { colour } = require('./../utils/color-reference')
const { lookupRequest } = require('./../utils/lookups')
const cardListTracker = require('./../utils/card-list-tracker')

module.exports = function (definition, options = {}) {
  const {
    lookup,
    min = 1,
    maxPages = 4,
    endpoint,
    color
  } = definition

  // With `lookup`, pages through that Action.Execute's results (sc-35263)
  if (lookup && cardListTracker.insideACardList()) {
    throw new Error(`Pagination lookup '${lookup}' can't be inside a CardList`)
  }
  const lookupDefinition = lookup ? (options.lookups || {})[lookup] : undefined
  if (lookup && !lookupDefinition) {
    throw new Error(`Pagination lookup '${lookup}' is not an Action.Execute with an id and ctxPaths in this card`)
  }
  if (lookupDefinition && !lookupDefinition.resultsPerPage) {
    throw new Error(`Pagination lookup '${lookup}' needs resultsPerPage on its Action.Execute`)
  }

  const state = lookup ? `data.${lookup}` : null
  const page = lookup ? `${state}.pagination.page` : definition.page
  const totalPages = lookup ? `${state}.pagination.totalPages` : definition.totalPages
  const onChange = lookup
    ? lookupRequest(lookupDefinition, 'Pagination')
    : hostRequest({ type: 'fetch', from: 'Pagination', endpoint })

  const builder = new ComponentBuilder(definition)

  const div = builder.addTag('div')

  const pagination = div
    .addChildTag('q-pagination')
    .addAttribute('v-if', `${totalPages} > 1`)
    .addAttribute('class', 'flex-center')
    .addAttribute('v-model', page)
    .addAttribute('@update:model-value', onChange)
    .addAttribute(':min', min)
    .addAttribute(':max', totalPages)
    .addAttribute(':max-pages', maxPages)
    .addAttribute('input', null)
    .addAttribute('color', colour(color) || 'brand')
    .addAttribute('direction-links', null)

  if (lookup) pagination.addAttribute(':disable', `${state}.loading`)

  return builder.compile()
}
