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
      `<q-separator class="q-my-md space-py-6" style="${SEPARATOR}" id="CARDSCRIPT_line"></q-separator>`
    )
    const apiLookup = build({ type: 'Input.ApiLookup', id: 'search', separator: true })
    apiLookupTracker.apiLookup.pop() // no EndInput.ApiLookup here, so leave the tracker as it was
    expect(apiLookup.match(/style="/g)).to.have.length(1)
    expect(apiLookup).to.include(`style="border: 1px solid var(--colour-border-strong, #858b8f); ${SEPARATOR}"`)
  })

  it('adds spacing to container tags', function () {
    expect(build({ type: 'Tab', title: 'A', spacing: 'small' })).to.equal('<q-tab-panel name="tab-0" class="space-py-1">')
    expect(build({ type: 'ImageSet', id: 'photos', spacing: 'none' })).to.equal('<div id="CARDSCRIPT_photos">')
  })

  it('adds an id for scrolling to', function () {
    expect(build({ type: 'ColumnSet', id: 'cols' })).to.include('id="CARDSCRIPT_cols"')
    expect(build({ type: 'FactSet', id: 'facts', facts: [] })).to.include('id="CARDSCRIPT_facts"')
  })
})

describe('one spacing scale (sc-34748)', function () {
  const applySpacing = require('./../lib/utils/apply-spacing')
  const spacingClasses = spacing => {
    const classes = []
    applySpacing({ spacing, classes })
    return classes
  }

  it('maps every spacing name to a token class', function () {
    expect(spacingClasses('none')).to.eql([])
    expect(spacingClasses('small')).to.eql(['space-py-1'])
    expect(spacingClasses('default')).to.eql(['space-py-2'])
    expect(spacingClasses('medium')).to.eql(['space-py-4'])
    expect(spacingClasses('large')).to.eql(['space-py-6'])
    expect(spacingClasses('extraLarge')).to.eql(['space-py-8'])
    expect(spacingClasses('padding')).to.eql(['space-pa-4'])
  })

  it('uses the default step when spacing is not set or not on the scale', function () {
    expect(spacingClasses(undefined)).to.eql(['space-py-2'])
    expect(spacingClasses('huge')).to.eql(['space-py-2'])
  })

  it('no Quasar spacing classes for spacing', function () {
    const html = ['TextBlock', 'Container', 'ColumnSet', 'Image'].map(type => build({ type, text: 'A', spacing: 'large' })).join('')
    expect(html).to.not.match(/q-p[ay]-(sm|md|lg|xl)/)
  })

  it('ActionSet, FactSet and Input.ApiLookup use the scale', function () {
    expect(build({ type: 'ActionSet', actions: [], spacing: 'large' })).to.include('space-py-6')
    expect(build({ type: 'ActionSet', actions: [], spacing: 'large' })).to.not.include('q-mt-')
    expect(build({ type: 'FactSet', spacing: 'medium', facts: [{ title: 'A', value: 'B' }] })).to.include('space-mt-4')
    const apiLookup = build({ type: 'Input.ApiLookup', id: 'scaleLookup', spacing: 'small' })
    apiLookupTracker.apiLookup.pop()
    expect(apiLookup).to.include('class="space-pa-4 space-py-1"')
  })

  it('List items have even padding and a divider between them', function () {
    const html = build({ type: 'List', id: 'l', arrayPath: 'data.rows', templates: { label: '{{ item.name }}' } })
    expect(html).to.include('style="padding: var(--space-3, 12px) 0"')
    expect(html).to.include(':style="idx > 0 ? \'border-top: 1px solid var(--colour-border, #b1b4b6)\' : \'\'"')
    expect(html).to.not.include('q-px-none\'')
  })
})

describe('text and actions in a row (sc-35350)', function () {
  it('wraps, so labels and buttons never squeeze', function () {
    const html = build({ type: 'Container', justifyContent: true, padding: 'none' })
    const sectionClasses = html.match(/<q-card-section[^>]* class="([^"]*)"/)[1].split(' ')
    expect(sectionClasses).to.include.members(['q-pa-none', 'content-row'])
    expect(html).to.include('flex-wrap: wrap')
    expect(html).to.include('gap: var(--space-2, 8px)')
  })

  it('gives a button its full label as a title, unless it has a tooltip', function () {
    expect(build({ type: 'Action.Submit', title: 'Search tasks' })).to.include('title="Search tasks"')
    expect(build({ type: 'Action.Submit', title: 'Go', tooltip: 'Search' })).to.not.include('title="Go"')
  })

  it('leaves other containers unchanged', function () {
    const html = build({ type: 'Container' })
    expect(html).to.not.include('content-row')
    expect(html).to.not.include('display: flex')
  })
})
