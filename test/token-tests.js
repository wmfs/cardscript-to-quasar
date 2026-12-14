/* eslint-env mocha */

'use strict'
const chai = require('chai')
const expect = chai.expect
const { COLORS, token } = require('./../lib/utils/color-reference')
const TabSet = require('./../lib/builders/TabSet')
const Container = require('./../lib/builders/Container')
const applyTitleLabel = require('./../lib/utils/apply-title-label')
const ComponentBuilder = require('./../lib/utils/Component-builder')

describe('design token tests (sc-35040)', function () {
  it('token() returns a CSS variable with the signed-off value as fallback', () => {
    expect(token('colour-border')).to.eql('var(--colour-border, #b1b4b6)')
    expect(token('colour-danger')).to.eql('var(--colour-danger, #ba1a1a)')
  })

  it('token() rejects an unknown token', () => {
    expect(() => token('colour-nope')).to.throw('Unknown design token: colour-nope')
  })

  it('warning maps to the Quasar warning colour, which the host app maps to colour-warn', () => {
    expect(COLORS.warning).to.eql('warning')
  })

  it('TabSet uses the indicator for the selected tab, with no grey box classes', () => {
    const html = TabSet({ type: 'TabSet', id: 'tabs', tabs: [{ title: 'One' }, { title: 'Two' }] }, {})
    expect(html).to.include('indicator-color="primary"')
    expect(html).to.not.include('active-tab-border')
    expect(html).to.not.include('active-bg-color')
    expect(html).to.not.include('text-dark')
  })

  it('bordered Container uses colour-border-strong', () => {
    const html = Container({ type: 'Container', bordered: true }, {})
    expect(html).to.include('border-color: var(--colour-border-strong, #858b8f)')
  })

  it('subtitle uses the form-hint class', () => {
    const builder = new ComponentBuilder({ type: 'TextBlock' })
    const source = builder.addTag('div')
    applyTitleLabel({ source, title: 'Question', subtitle: 'Hint text' })
    const html = builder.compile()
    expect(html).to.include('<div class="form-hint">Hint text</div>')
    expect(html).to.not.include('form-sublabel')
  })
})

describe('colour fills and tints (sc-35040)', function () {
  const Chip = require('./../lib/builders/Chip')
  const Action = require('./../lib/builders/Action-template')
  const { fill, tint } = require('./../lib/utils/color-reference')

  it('light and standard are one neutral with dark text', () => {
    expect(fill('light')).to.eql({ color: 'neutral', textColor: 'on-neutral' })
    expect(fill('standard')).to.eql({ color: 'neutral', textColor: 'on-neutral' })
    expect(tint('light')).to.eql('bg-neutral')
  })

  it('Container uses a tint, not a solid fill with white text', () => {
    const html = Container({ type: 'Container', color: 'good' }, {})
    expect(html).to.include('bg-ok-container')
    expect(html).to.not.include('text-white')
  })

  it('Chip uses a tint with the chip outline', () => {
    const html = Chip({ type: 'Chip', text: 'Done', color: 'good' }, null)
    expect(html).to.include('class="q-mt-md q-mr-sm q-mb-none q-ml-none bg-ok-container chip-outlined"')
  })

  it('Badge uses a tint', () => {
    const html = Chip({ type: 'Chip', style: 'badge', text: 'Light', color: 'light' }, null)
    expect(html).to.include('bg-neutral')
    expect(html).to.not.include('text-color')
  })

  it('standard buttons are neutral with dark text', () => {
    const html = Action({ type: 'Action.Cancel', title: 'Back' }, {}) + Action({ type: 'Action.Submit', title: 'Go', color: 'standard' }, {})
    expect(html).to.not.include('color="light"')
    expect(html).to.not.include('color="grey-5"')
    expect(html.match(/color="neutral" text-color="on-neutral"/g)).to.have.length(2)
  })
})

describe('lines on white (sc-35040 review)', function () {
  const TabSetBuilder = require('./../lib/builders/TabSet')
  const ComponentBuilder2 = require('./../lib/utils/Component-builder')
  const applyBadge = require('./../lib/utils/apply-badge')

  it('light and standard tab bars use the secondary text colour', () => {
    const html = TabSetBuilder({ type: 'TabSet', id: 't', color: 'light', tabs: [{ title: 'One' }] }, {})
    expect(html).to.include('indicator-color="text-secondary"')
  })

  it('outlined light badges use the secondary text colour', () => {
    const builder = new ComponentBuilder2({ type: 'TextBlock' })
    const source = builder.addTag('div')
    applyBadge({ source, color: 'standard', text: 'Draft', outline: true })
    const html = builder.compile()
    expect(html).to.include('color="text-secondary"')
    expect(html).to.not.include('grey-5')
  })
})
