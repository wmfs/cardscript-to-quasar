// Host requests (sc-35260). Cards never call a backend themselves: when a card needs to open something,
// fetch data or upload a file, the template calls host(request) and the host app answers it.
// The host app passes its handler to the card component. Request shapes: "Host" in cardscript-schema's README.

const { inspect } = require('./local-util')

// A template expression, evaluated when the card runs instead of being inlined as a value
class Expression {
  constructor (code) {
    this.code = code
  }
}

const expression = code => new Expression(code)

// The template call for a request (values in full, however deeply nested), e.g. host({ type: 'launch', from: 'clickToLaunch', launch: item.launches[0] })
function hostRequest (request) {
  const fields = Object.entries(request)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}: ${value instanceof Expression ? value.code : inspect(value, { depth: null })}`)

  return `host({ ${fields.join(', ')} })`
}

module.exports = { hostRequest, expression }
