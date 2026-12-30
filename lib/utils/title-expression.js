// Titles can hold templates, e.g. "Is the {{ data.type === 'A' ? 'concern' : 'advice' }} about a business?"
// A label is template text, so Vue fills those in. Error messages take the title as a JavaScript
// value instead, so it has to be turned into an expression, or the user sees the code.
const TEMPLATE = /\{\{([\s\S]*?)\}\}/g

function hasTemplate (title) {
  return typeof title === 'string' && title.search(TEMPLATE) > -1
}

// A JavaScript string that's safe inside {{ }} in a template, whatever it holds
function templateString (value) {
  return JSON.stringify(String(value)).replace(/[<>&{}]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))
}

// "Is the {{ data.a }} open?" becomes ["Is the ",(data.a)," open?"].join('')
// join, not +, so null and undefined show as nothing, as they do in the label.
// Not escaped for an attribute: the caller does that.
function titleExpression (title) {
  if (!hasTemplate(title)) return templateString(title)

  const parts = title
    .split(TEMPLATE) // text, code, text, code, ... text
    .map((part, i) => i % 2 ? part.trim() && `(${part.trim()})` : part && templateString(part))
    .filter(part => part)
  return `[${parts.join(',')}].join('')`
}

module.exports = { TEMPLATE, hasTemplate, templateString, titleExpression }
