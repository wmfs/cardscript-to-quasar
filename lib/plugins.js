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

module.exports = { helpers, pluginBuilder }
