const { followUpParents, showWhenOf } = require('./show-under')

// For each input id, the showWhen conditions that hide it: its own and every parent's.
// The error summary only lists a field while it's shown, so it never links to a field that
// isn't on the page. Inputs with no conditions aren't in the result.
module.exports = function shownWhen (body) {
  const conditions = {}

  // A follow-up only shows while the question it sits under does (see show-under.js)
  const under = followUpParents(body)
  const ownConditions = element => [
    ...(under.has(element) ? ownConditions(under.get(element)) : []),
    showWhenOf(element)
  ].filter(c => c)

  function walk (node, parents) {
    if (Array.isArray(node)) {
      node.forEach(child => walk(child, parents))
      return
    }
    if (!node || typeof node !== 'object') return

    const all = [...parents, ...ownConditions(node)]

    if (typeof node.type === 'string' && node.type.startsWith('Input.') && node.id && all.length && !conditions[node.id]) {
      conditions[node.id] = all
    }

    for (const [key, value] of Object.entries(node)) {
      if (key !== 'showWhen' && value && typeof value === 'object') walk(value, all)
    }
  }

  walk(body, [])
  return conditions
}
