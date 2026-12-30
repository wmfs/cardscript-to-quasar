// Follow-up inputs shown under a choice (sc-34906), e.g. a text box under "Other":
//   { type: 'Input.Text', id: 'reasonOther', showUnder: { id: 'reason', value: 'OTHER' } }
//
// The input stays a separate element in the card, so its data, default value and validation work as for
// any other input. showUnder says where it's displayed, and that it only shows while that choice is
// selected. showWhen is only needed for anything more: then both must be true. Everything about how the
// card says so is in this file: the ChoiceSet builder is given { value, showWhen, template } for each
// follow-up. cardscript-post-processor and the host app work out the same condition: keep them the same.
//
// An input that can't be placed (no ChoiceSet with that id before it in the same list of elements, or no
// choice with that value) shows where it is in the card, on the same condition.

// "The question above is answered with this value". One answer or a list, so it works for radios,
// dropdowns and checkboxes. In single quotes with nothing that needs escaping in an attribute, as it's
// used wherever a showWhen is
function showUnderCondition (showUnder, dataPath = 'data') {
  if (!showUnder || !showUnder.id) return undefined
  const { id, value } = showUnder
  const literal = typeof value === 'string'
    ? `'${JSON.stringify(value).slice(1, -1).replace(/\\"/g, '\\u0022').replace(/['<>&{}]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))}'`
    : JSON.stringify(value)
  return `[].concat(${dataPath}.${id}).includes(${literal})`
}

// An element's showWhen, with the condition from its showUnder. undefined when it has neither
function showWhenOf ({ showWhen, showUnder }, dataPath) {
  const own = typeof showWhen === 'string' && showWhen.trim() ? showWhen.trim() : undefined
  const implied = showUnderCondition(showUnder, dataPath)
  return own && implied ? `${implied} && (${own})` : implied || own
}

// Map of ChoiceSet element to its follow-up elements, in card order
function followUps (body) {
  const byParent = new Map()

  function walk (node) {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) {
      node.forEach((element, i) => {
        const parent = findParent(element, node.slice(0, i))
        if (parent) byParent.set(parent, [...(byParent.get(parent) || []), element])
      })
    }
    Object.values(node).forEach(walk)
  }

  walk(body)
  return byParent
}

function findParent (element, before) {
  if (!element || typeof element.type !== 'string' || !element.type.startsWith('Input.')) return undefined
  const { showUnder } = element
  if (!showUnder || !showUnder.id) return undefined
  // The nearest one: a card can have several with the same id, each with its own showWhen
  return [...before].reverse().find(e => e && e.type === 'Input.ChoiceSet' && e.id === showUnder.id && hasChoice(e, showUnder.value))
}

// Choices from data (choicesPath) aren't known yet
function hasChoice ({ choices, choicesPath }, value) {
  if (choicesPath) return true
  return Array.isArray(choices) && choices.some(c => c && c.value === value)
}

// Map of follow-up element to the ChoiceSet element it sits under. By element, not id: a card can have
// two questions with the same id
function followUpParents (body) {
  const parents = new Map()
  for (const [parent, elements] of followUps(body)) {
    for (const element of elements) parents.set(element, parent)
  }
  return parents
}

module.exports = { followUps, followUpParents, showWhenOf }
