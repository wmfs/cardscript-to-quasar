const dateField = require('./../utils/date-field')

module.exports = function (definition, options) {
  const { style, withSeconds, onChangeResetDataPaths, onSelectionEndpoint } = definition
  return dateField(definition, { style, withSeconds, onChangeResetDataPaths, onSelectionEndpoint })
}
