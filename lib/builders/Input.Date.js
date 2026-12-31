const dateField = require('./../utils/date-field')

module.exports = function (definition, options) {
  const { style, autocomplete, onChangeResetDataPaths, onSelectionEndpoint } = definition
  return dateField(definition, { style, autocomplete, onChangeResetDataPaths, onSelectionEndpoint })
}
