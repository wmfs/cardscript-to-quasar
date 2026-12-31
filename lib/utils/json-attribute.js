// An object as JavaScript that's safe in a double-quoted attribute
module.exports = value => JSON.stringify(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
