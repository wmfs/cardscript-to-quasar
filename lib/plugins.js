// Cardscript plugins (sc-34960): elements whose builder lives in their own package, registered with
// registerPlugin from @wmfs/cardscript-schema. The registry is shared through globalThis, so this package
// reads it without depending on cardscript-schema.

const ComponentBuilder = require('./utils/Component-builder')
const applyElementLayout = require('./utils/apply-element-layout')
const applyComponentId = require('./utils/apply-component-id')
const applySpacing = require('./utils/apply-spacing')
const applySeparator = require('./utils/apply-separator')
const { inspect } = require('./utils/local-util')

const KEY = Symbol.for('wmfs.cardscript.plugins')

// Passed to every plugin builder. Use this ComponentBuilder: its data paths know about card lists and API lookups.
const helpers = { ComponentBuilder, applyElementLayout, applyComponentId, applySpacing, applySeparator, inspect }

// A builder for a plugin element type, in the same shape as ./builders, or undefined
function pluginBuilder (type) {
  const registry = globalThis[KEY]
  const element = registry && registry.elements.get(type)
  if (!element) return undefined
  return { conversionFunction: (definition, options, idx) => element.builder(definition, options, helpers, idx) }
}

// The inputs a plugin element validates, for the error summary: [{ id, title, ask }], or undefined
// when the plugin doesn't say (then the summary lists the element's own id and title)
function pluginSummaryFields (element) {
  const registry = globalThis[KEY]
  const plugin = registry && registry.elements.get(element.type)
  if (!plugin || typeof plugin.summaryFields !== 'function') return undefined
  let fields
  try {
    fields = plugin.summaryFields(element)
  } catch (err) {
    console.warn(`Cardscript plugin ${plugin.plugin}: summaryFields failed for ${element.type} "${element.id}", so the summary lists it by its id`, err)
    return undefined
  }
  if (!Array.isArray(fields)) return undefined
  return fields
    .filter(f => f && typeof f.id === 'string' && f.id)
    .map(({ id, title, ask }) => ({ id, title: typeof title === 'string' ? title : '', ask: ask || 'enter' }))
}

module.exports = { helpers, pluginBuilder, pluginSummaryFields }
