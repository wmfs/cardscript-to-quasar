const Tag = require('./../builders/Tag')

// The attributes a tag inside another element has (sc-35116): no type or spacing of its own.
// Used for an input's tag, the tags in a TagGroup, the badge tags of a List, FactSet,
// MarkupTable, CardList and Collapsible, and a Table flag, so they all look the same.
function tagOnly ({ text, color, icon, outline, showWhen }) {
  return { type: 'Tag', text, color, icon, outline, showWhen }
}

// The compiled tags, for a builder that writes its template as a string (e.g. Collapsible).
// A tag without text is skipped: the icon is decorative, so a tag needs text to say what it means.
function tagsTemplate (tags, options) {
  return (Array.isArray(tags) ? tags : [])
    .filter(tag => tag && tag.text)
    .map(tag => Tag(tagOnly(tag), options))
    .join('')
}

// Adds each tag to source
function applyTags (source, tags, options) {
  const template = tagsTemplate(tags, options)
  if (template) source.addRaw(template)
}

module.exports = { applyTags, tagsTemplate, tagOnly }
