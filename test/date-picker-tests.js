/* eslint-env mocha */

const expect = require('chai').expect
const cardscriptToQuasar = require('./../lib')

const build = (...body) => cardscriptToQuasar({ type: 'AdaptiveCard', body }).template
const tags = (template, name) => template.match(new RegExp(`<${name}(?:"[^"]*"|[^">])*>`, 'g')) || []

const MASK = 'YYYY-MM-DDTHH:mm:ssZ'

// Saved dates and $TODAY defaults have milliseconds, which the pickers can't read with this mask.
// Given one, they open empty: a new time then lands on today, and a new date at midnight (sc-35502)
describe('Date and time pickers', () => {
  const template = build({ type: 'Input.Date', id: 'd' }, { type: 'Input.DateTime', id: 'dt' })
  const dates = tags(template, 'q-date')
  const times = tags(template, 'q-time')

  it('builds a calendar for each, and a clock for DateTime', () => {
    expect(dates.length).to.equal(2)
    expect(times.length).to.equal(1)
  })

  it('gives the pickers the value in the format they read', () => {
    expect(dates[0]).to.contain(`:model-value="formatDate(data.d, '${MASK}') || null"`)
    expect(dates[1]).to.contain(`:model-value="formatDate(data.dt, '${MASK}') || null"`)
    expect(times[0]).to.contain(`:model-value="formatDate(data.dt, '${MASK}') || null"`)
    for (const picker of [...dates, ...times]) {
      expect(picker).to.contain(`mask="${MASK}"`)
      expect(picker).to.not.contain('v-model')
    }
  })

  it('saves what is picked', () => {
    expect(dates[0]).to.contain('@update:model-value="val => (data.d = val, action(\'DateTimeEntry\'')
    expect(dates[1]).to.contain('@update:model-value="val => (data.dt = val, action(\'DateTimeEntry\'')
    expect(times[0]).to.contain('@update:model-value="val => (data.dt = val)"')
  })
})
