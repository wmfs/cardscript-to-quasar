const Tag = require('./../builders/Tag')

// The attributes a tag inside another element has (sc-35116): no type or spacing of its own.
// Used for an input's tag, the tags in a TagGroup, and the badge tags of a List, FactSet,
// MarkupTable and CardList, so they all look the same.
function tagOnly ({ text, color, icon, outline, showWhen }) {
  return { type: 'Tag', text, color, icon, outline, showWhen }
}

// Adds each tag to source. A tag without text is skipped: the icon is decorative,
// so a tag needs text to say what it means.
function applyTags (source, tags, options) {
  for (const tag of Array.isArray(tags) ? tags : []) {
    if (!tag || !tag.text) continue
    source.addRaw(Tag(tagOnly(tag), options))
  }
}

module.exports = { applyTags, tagOnly }
