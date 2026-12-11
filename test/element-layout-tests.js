/* eslint-env mocha */

'use strict'
const builders = require('./../lib/builders')
const apiLookupTracker = require('./../lib/utils/api-lookup-tracker')
const chai = require('chai')
const expect = chai.expect

const build = definition => builders[definition.type].conversionFunction(definition, {}, 0)
const SEPARATOR = 'border-top: 1px solid rgb(238, 238, 238); margin-top: 8px; padding-top: 8px'

describe('spacing, separator and id on builders that used to ignore them', function () {
  it('leaves elements without them unchanged', function () {
    expect(build({ type: 'Separator' })).to.equal('<q-separator class="q-my-md"></q-separator>')
    expect(build({ type: 'Tab', title: 'A' })).to.equal('<q-tab-panel name="tab-0">')
  })

  it('adds spacing and separator to the existing class and style', function () {
    expect(build({ type: 'Separator', spacing: 'large', separator: true, id: 'line' })).to.equal(
      `<q-separator class="q-my-md q-py-lg" style="${SEPARATOR}" id="CARDSCRIPT_line"></q-separator>`
    )
    const apiLookup = build({ type: 'Input.ApiLookup', id: 'search', separator: true })
    apiLookupTracker.apiLookup.pop() // no EndInput.ApiLookup here, so leave the tracker as it was
    expect(apiLookup.match(/style="/g)).to.have.length(1)
    expect(apiLookup).to.include(`style="border: 1px solid var(--colour-border-strong, #858b8f); ${SEPARATOR}"`)
  })

  it('adds spacing to container tags', function () {
    expect(build({ type: 'Tab', title: 'A', spacing: 'small' })).to.equal('<q-tab-panel name="tab-0" class="q-py-sm">')
    expect(build({ type: 'ImageSet', id: 'photos', spacing: 'none' })).to.equal('<div id="CARDSCRIPT_photos">')
  })

  it('adds an id for scrolling to', function () {
    expect(build({ type: 'ColumnSet', id: 'cols' })).to.include('id="CARDSCRIPT_cols"')
    expect(build({ type: 'FactSet', id: 'facts', facts: [] })).to.include('id="CARDSCRIPT_facts"')
  })
})
