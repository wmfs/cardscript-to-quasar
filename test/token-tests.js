/* eslint-env mocha */

'use strict'
const chai = require('chai')
const expect = chai.expect
const { colour } = require('./../lib/utils/color-reference')
const { token } = require('./../lib/utils/design-tokens')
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

  it('warning maps to the warn token', () => {
    expect(colour('warning')).to.eql('warn')
  })

  it('TabSet uses the indicator for the selected tab, with no grey box classes', () => {
    const html = TabSet({ type: 'TabSet', id: 'tabs', tabs: [{ title: 'One' }, { title: 'Two' }] }, {})
    expect(html).to.include('indicator-color="brand"')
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
    expect(tint('light')).to.eql('bg-neutral-container')
  })

  it('Container uses a tint, not a solid fill with white text', () => {
    const html = Container({ type: 'Container', color: 'good' }, {})
    expect(html).to.include('bg-ok-container')
    expect(html).to.not.include('text-white')
  })

  it('Chip is a status tag with a tint, not an outlined chip (sc-35342)', () => {
    const html = Chip({ type: 'Chip', text: 'Done', color: 'good' }, null)
    expect(html).to.include('class="space-ma-1 status-tag bg-ok-container"')
    expect(html).to.not.include('chip-outlined')
  })

  it('Chip with no colour is a neutral status tag', () => {
    const html = Chip({ type: 'Chip', text: 'Draft' }, null)
    expect(html).to.include('status-tag bg-neutral-container')
  })

  it('Badge is a status tag with a tint', () => {
    const html = Chip({ type: 'Chip', style: 'badge', text: 'Light', color: 'light' }, null)
    expect(html).to.include('status-tag bg-neutral-container')
    expect(html).to.not.include('text-color')
  })

  it('Back and Cancel are outlined secondary buttons; color standard is a neutral fill with dark text', () => {
    const back = Action({ type: 'Action.Cancel', title: 'Back' }, {})
    expect(back).to.include('outline color="brand"')
    expect(back).to.include('action-btn--secondary')
    const grey = Action({ type: 'Action.Submit', title: 'Go', color: 'standard' }, {})
    expect(grey).to.include('color="neutral" text-color="on-neutral"')
    expect(back + grey).to.not.match(/color="(light|grey-5)"/)
  })
})

describe('lines on white (sc-35040 review)', function () {
  const TabSetBuilder = require('./../lib/builders/TabSet')
  const ComponentBuilder2 = require('./../lib/utils/Component-builder')
  const applyBadge = require('./../lib/utils/apply-badge')

  it('light and standard tab bars use the secondary text colour', () => {
    const html = TabSetBuilder({ type: 'TabSet', id: 't', color: 'light', tabs: [{ title: 'One' }] }, {})
    expect(html).to.include('indicator-color="subtle"')
  })

  it('outlined light badges use the secondary text colour', () => {
    const builder = new ComponentBuilder2({ type: 'TextBlock' })
    const source = builder.addTag('div')
    applyBadge({ source, color: 'standard', text: 'Draft', outline: true })
    const html = builder.compile()
    expect(html).to.include('color="subtle"')
    expect(html).to.not.include('grey-5')
  })
})
