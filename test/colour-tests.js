/* eslint-env mocha */

'use strict'
const chai = require('chai')
const expect = chai.expect
const { colour, line, fill, tint, COLOUR_NAMES } = require('./../lib/utils/color-reference')
const ComponentBuilder = require('./../lib/utils/Component-builder')
const applyBadge = require('./../lib/utils/apply-badge')

const QUASAR_NAMES = /"(primary|secondary|accent|positive|negative|warning|dark|black|grey(-\d+)?|light)"/

function badgeHtml (props) {
  const builder = new ComponentBuilder({ type: 'TextBlock' })
  applyBadge({ source: builder.addTag('div'), text: 'Badge', ...props })
  return builder.compile()
}

describe('one colour list on design tokens (sc-34749)', function () {
  it('token names map to themselves', () => {
    for (const name of ['brand', 'ok', 'warn', 'danger', 'info', 'live', 'link']) {
      expect(colour(name)).to.eql(name)
      expect(fill(name)).to.eql({ color: name, textColor: 'white' })
    }
  })

  it('grey uses the secondary text colour for text and the neutral for fills', () => {
    expect(colour('grey')).to.eql('subtle')
    expect(line('grey')).to.eql('subtle')
    expect(fill('grey')).to.eql({ color: 'neutral', textColor: 'on-neutral' })
    expect(tint('grey')).to.eql('bg-neutral-container')
  })

  it('old names are aliases', () => {
    const aliases = { accent: 'brand', good: 'ok', warning: 'warn', attention: 'danger', light: 'grey', standard: 'grey' }
    for (const [name, token] of Object.entries(aliases)) {
      expect(colour(name)).to.eql(colour(token))
      expect(fill(name)).to.eql(fill(token))
      expect(tint(name)).to.eql(tint(token))
    }
    expect(colour('dark')).to.eql('body')
    expect(colour('black')).to.eql('body')
  })

  it('unknown names give nothing', () => {
    for (const name of ['nope', 'primary', 'toString', undefined, null]) {
      expect(colour(name)).to.eql(undefined)
      expect(fill(name)).to.eql(undefined)
    }
  })

  it('no colour name maps to a Quasar colour name', () => {
    for (const name of COLOUR_NAMES) {
      expect(`"${colour(name)}"`).to.not.match(QUASAR_NAMES)
      expect(`"${line(name)}"`).to.not.match(QUASAR_NAMES)
      expect(`"${fill(name).color}"`).to.not.match(QUASAR_NAMES)
    }
  })
})

describe('components use the colour list (sc-34749)', function () {
  const TextBlock = require('./../lib/builders/TextBlock')
  const Icon = require('./../lib/builders/Icon')
  const TimelineEntry = require('./../lib/builders/TimelineEntry')
  const Pagination = require('./../lib/builders/Pagination')
  const TabSet = require('./../lib/builders/TabSet')
  const Action = require('./../lib/builders/Action-template')
  const ChoiceSet = require('./../lib/builders/Input.ChoiceSet')

  it('TextBlock text', () => {
    expect(TextBlock({ type: 'TextBlock', text: 'Hi', color: 'attention' }, {})).to.include('text-danger')
    expect(TextBlock({ type: 'TextBlock', text: 'Hi', color: 'light' }, {})).to.include('text-subtle')
    expect(TextBlock({ type: 'TextBlock', text: 'Hi', color: 'live' }, {})).to.include('text-live')
  })

  it('Icon colour, with no text-color', () => {
    const html = Icon({ type: 'Icon', icon: 'home', color: 'good' }, {})
    expect(html).to.include('color="ok"')
    expect(html).to.not.include('text-color')
  })

  it('TimelineEntry dot', () => {
    expect(TimelineEntry({ type: 'TimelineEntry', color: 'warning' }, {})).to.include('color="warn"')
  })

  it('Pagination defaults to brand', () => {
    expect(Pagination({ type: 'Pagination', page: 'data.page', totalPages: 'data.pages' }, {})).to.include('color="brand"')
    expect(Pagination({ type: 'Pagination', page: 'data.page', totalPages: 'data.pages', color: 'ok' }, {})).to.include('color="ok"')
  })

  it('TabSet indicator and tab badges, colour or color', () => {
    const html = TabSet({
      type: 'TabSet',
      id: 't',
      color: 'good',
      tabs: [
        { title: 'One', badge: { colour: 'attention' } },
        { title: 'Two', badge: { color: 'warn', showWhen: 'data.x' } },
        { title: 'Three', badge: { icon: 'star' } }
      ]
    }, {})
    expect(html).to.include('indicator-color="ok"')
    expect(html).to.include('alert="danger"')
    expect(html).to.include(':alert="(data.x) ? \'warn\' : false"')
    expect(html).to.include('alert="brand"')
  })

  it('Action colour', () => {
    expect(Action({ type: 'Action.Submit', title: 'Go', color: 'danger' }, {})).to.include('color="danger" text-color="white"')
    expect(Action({ type: 'Action.Submit', title: 'Go' }, {})).to.include('color="ok" text-color="white"')
  })

  it('ChoiceSet controls', () => {
    const html = ChoiceSet({ type: 'Input.ChoiceSet', id: 'pick', style: 'expanded', choices: [] }, {})
    expect(html).to.include("good: 'ok'")
    expect(html).to.include("[opt.color] || 'brand'")
    expect(html).to.not.match(/'primary'|'positive'|'negative'/)
  })

  it('badges take colour or color, colour first', () => {
    expect(badgeHtml({ colour: 'good' })).to.include('bg-ok-container')
    expect(badgeHtml({ color: 'good' })).to.include('bg-ok-container')
    expect(badgeHtml({ colour: 'attention', color: 'good' })).to.include('bg-danger-container')
    expect(badgeHtml({ colour: 'ok', floating: true })).to.include('color="ok" text-color="white"')
  })

  it('status tags are pills, not square (sc-35342)', () => {
    expect(badgeHtml({ colour: 'good' })).to.include('status-tag bg-ok-container')
    expect(badgeHtml({ colour: 'good' })).to.not.include('square')
    expect(badgeHtml({})).to.include('status-tag bg-neutral-container')
    expect(badgeHtml({ colour: 'ok', floating: true })).to.not.include('status-tag')
  })
})
