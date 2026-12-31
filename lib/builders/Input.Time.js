const dateField = require('./../utils/date-field')

module.exports = function (definition, options) {
  const { withSeconds } = definition
  return dateField(definition, { withSeconds })
}
