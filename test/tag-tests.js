/* eslint-env mocha */

'use strict'
const Tag = require('./../lib/builders/Tag')
const TagGroup = require('./../lib/builders/TagGroup')
const Icon = require('./../lib/builders/Icon')
const chai = require('chai')
const expect = chai.expect

describe('Tag (sc-34765)', function () {
  it('text only: a grey status tag', function () {
    expect(Tag({ type: 'Tag', text: 'TEXT' }, null))
      .to.eql('<span class="space-ma-1 status-tag bg-neutral-container"><span>TEXT</span></span>')
  })

  it('icon before the text, hidden from screen readers', function () {
    expect(Tag({ type: 'Tag', text: 'TEXT', icon: 'repeat', color: 'ok' }, null))
      .to.eql('<span class="space-ma-1 status-tag bg-ok-container"><q-icon name="repeat" aria-hidden="true"></q-icon><span>TEXT</span></span>')
  })

  it('every design tone has its tint', function () {
    const tints = {
      live: 'bg-danger-container',
      danger: 'bg-danger-container',
      warn: 'bg-warn-container',
      ok: 'bg-ok-container',
      info: 'bg-info-container',
      brand: 'bg-info-container',
      grey: 'bg-neutral-container'
    }
    for (const [color, tint] of Object.entries(tints)) {
      expect(Tag({ type: 'Tag', text: color, color }, null), color).to.include(`status-tag ${tint}"`)
    }
  })

  it('has no tooltip repeating the text', function () {
    expect(Tag({ type: 'Tag', text: 'TEXT' }, null)).to.not.include('q-tooltip')
  })

  it('shows when showWhen is true', function () {
    expect(Tag({ type: 'Tag', text: 'TEXT', showWhen: 'data.a' }, null)).to.match(/^<template v-if="data.a"><span/)
  })

  it('takes color, like every other component (sc-34749)', function () {
    expect(Tag({ type: 'Tag', text: 'TEXT', color: 'ok' }, null)).to.include('bg-ok-container')
  })
  it('outline: border and text in the colour, no fill (sc-35116)', function () {
    expect(Tag({ type: 'Tag', text: 'TEXT', color: 'danger', outline: true }, null))
      .to.eql('<span class="space-ma-1 status-tag status-tag--outline text-danger"><span>TEXT</span></span>')
    expect(Tag({ type: 'Tag', text: 'TEXT', outline: true }, null)).to.include('status-tag--outline text-subtle')
    expect(Tag({ type: 'Tag', text: 'TEXT', color: 'ok', icon: 'check', outline: true }, null))
      .to.eql('<span class="space-ma-1 status-tag status-tag--outline text-ok"><q-icon name="check" aria-hidden="true"></q-icon><span>TEXT</span></span>')
  })
})

describe('List, FactSet, MarkupTable and CardList tags (sc-35116, sc-35436)', function () {
  const List = require('./../lib/builders/List')
  const FactSet = require('./../lib/builders/FactSet')
  const MarkupTable = require('./../lib/builders/MarkupTable')
  const CardList = require('./../lib/builders/CardList')

  const tags = [
    { text: 'Open', color: 'ok' },
    { text: 'Late', color: 'danger', icon: 'warning', outline: true, showWhen: 'item.late' },
    { color: 'warn', icon: 'priority_high' }
  ]
  const open = '<span class="space-ma-1 status-tag bg-ok-container"><span>Open</span></span>'
  const late = '<template v-if="item.late"><span class="space-ma-1 status-tag status-tag--outline text-danger"><q-icon name="warning" aria-hidden="true"></q-icon><span>Late</span></span></template>'

  function expectTags (html) {
    expect(html).to.include(open + late)
    expect(html).to.not.include('q-chip')
    expect(html).to.not.include('priority_high') // no text, so left out
  }

  it('List, both styles', function () {
    expectTags(List({ type: 'List', arrayPath: 'data.x', templates: { label: 'L', tags } }, {}))
    expectTags(List({ type: 'List', listStyle: 'card', arrayPath: 'data.x', templates: { label: 'L', tags } }, {}))
  })

  it('FactSet', function () {
    expectTags(FactSet({ type: 'FactSet', facts: [{ title: 'T', value: 'V', tags }] }, {}))
  })

  it('MarkupTable, both orientations', function () {
    const columns = [{ title: 'T', value: '{{ item.v }}', tags }]
    expectTags(MarkupTable({ type: 'MarkupTable', arrayPath: 'data.x', columns }, {}))
    expectTags(MarkupTable({ type: 'MarkupTable', arrayPath: 'data.x', orientation: 'vertical', columns }, {}))
  })

  it('CardList', function () {
    expectTags(CardList({ type: 'CardList', id: 'c', instanceTemplate: { title: 'T', tags }, card: { type: 'AdaptiveCard', body: [] } }, {}))
    // The parser closes a CardList after its card; called on its own here, so close it
    require('./../lib/utils/card-list-tracker').removeCardList('c')
  })

  it('badge is renamed tags (sc-35436): a badge is not shown', function () {
    const badge = tags
    expect(List({ type: 'List', arrayPath: 'data.x', templates: { label: 'L', badge } }, {})).to.not.include('status-tag')
    expect(FactSet({ type: 'FactSet', facts: [{ title: 'T', value: 'V', badge }] }, {})).to.not.include('status-tag')
    expect(MarkupTable({ type: 'MarkupTable', arrayPath: 'data.x', columns: [{ title: 'T', value: 'V', badge }] }, {})).to.not.include('status-tag')
  })
})

describe('Collapsible tags and Table flag (sc-35436)', function () {
  const Collapsible = require('./../lib/builders/Collapsible')
  const Table = require('./../lib/builders/Table')

  it('Collapsible: tags beside the title', function () {
    const html = Collapsible({
      type: 'Collapsible',
      title: 'Title',
      tags: [
        { text: '3', color: 'danger' },
        { text: 'Late', color: 'warn', icon: 'warning', outline: true, showWhen: 'data.late' },
        { color: 'ok', icon: 'check' }
      ]
    }, {})
    expect(html).to.include(
      '<q-item-label>Title' +
      '<span class="space-ma-1 status-tag bg-danger-container"><span>3</span></span>' +
      '<template v-if="data.late"><span class="space-ma-1 status-tag status-tag--outline text-warn"><q-icon name="warning" aria-hidden="true"></q-icon><span>Late</span></span></template>' +
      '</q-item-label>'
    )
    expect(html).to.not.include('q-badge')
    expect(html).to.not.include('name="check"') // no text, so left out
  })

  it('Collapsible: badge and badgeColor are gone', function () {
    const html = Collapsible({ type: 'Collapsible', title: 'Title', badge: 'Old', badgeColor: 'danger' }, {})
    expect(Collapsible({ type: 'Collapsible', title: 'Title', badge: [{ text: 'Old' }] }, {})).to.not.include('status-tag')
    expect(html).to.not.include('status-tag')
    expect(html).to.not.include('Old')
  })

  it('Table: a flag is a tag shown when the row matches', function () {
    const html = Table({
      type: 'Table',
      arrayPath: 'data.rows',
      columns: [{ title: 'Name', field: 'name', flag: { field: 'status', value: 'late', text: 'Late', color: 'danger', icon: 'warning' } }]
    }, {})
    expect(html).to.include(
      '<template v-if="props.row[\'status\'] === \'late\'"><span class="space-ma-1 status-tag bg-danger-container"><q-icon name="warning" aria-hidden="true"></q-icon><span>Late</span></span></template>'
    )
    expect(html).to.not.include('q-chip')
  })
})

describe('tag spacing (sc-34748)', function () {
  it('even space around a tag when spacing is not set', function () {
    expect(Tag({ text: 'TEXT', spacing: null }, null)).to.include('<span class="space-ma-1 status-tag bg-neutral-container">')
  })

  it('spacing sets the space above and below from the spacing scale', function () {
    const cases = {
      none: 'space-my-0',
      small: 'space-my-1',
      default: 'space-my-2',
      medium: 'space-my-4',
      large: 'space-my-6',
      extraLarge: 'space-my-8'
    }
    for (const [spacing, expected] of Object.entries(cases)) {
      expect(Tag({ text: 'TEXT', spacing }, null)).to.include(`class="${expected} space-mx-1 status-tag bg-neutral-container"`)
    }
  })
})

describe('TagGroup (sc-34765)', function () {
  it('puts its tags in one wrapping row', function () {
    const html = TagGroup({
      type: 'TagGroup',
      tags: [{ text: 'Open', color: 'ok' }, { text: 'Overdue', color: 'danger', icon: 'warning', showWhen: 'data.late' }]
    }, null)
    expect(html).to.eql(
      '<div class="tag-group row items-center">' +
      '<span class="space-ma-1 status-tag bg-ok-container"><span>Open</span></span>' +
      '<template v-if="data.late"><span class="space-ma-1 status-tag bg-danger-container"><q-icon name="warning" aria-hidden="true"></q-icon><span>Overdue</span></span></template>' +
      '</div>'
    )
  })

  it('spacing sets the space above and below the group', function () {
    expect(TagGroup({ type: 'TagGroup', spacing: 'large', tags: [{ text: 'A' }] }, null))
      .to.include('<div class="tag-group row items-center space-my-6">')
  })

  it('tags take no spacing of their own, and tags with no text are left out', function () {
    const html = TagGroup({ type: 'TagGroup', tags: [{ text: 'A', spacing: 'large' }, { color: 'ok' }, null] }, null)
    expect(html).to.eql('<div class="tag-group row items-center"><span class="space-ma-1 status-tag bg-neutral-container"><span>A</span></span></div>')
  })

  it('hides the whole group with showWhen', function () {
    expect(TagGroup({ type: 'TagGroup', showWhen: 'data.a', tags: [{ text: 'A' }] }, null)).to.match(/^<template v-if="data.a"><div/)
  })

  it('is empty, not an error, with no tags', function () {
    expect(TagGroup({ type: 'TagGroup' }, null)).to.eql('<div class="tag-group row items-center"></div>')
  })
})

describe('Icon size and altText (sc-34765)', function () {
  it('is decorative by default: hidden from screen readers, at the default size', function () {
    expect(Icon({ type: 'Icon', icon: 'home' }, {}))
      .to.include('<q-icon name="home" size="32px" aria-hidden="true"></q-icon>')
  })

  it('altText is read out as an image', function () {
    const html = Icon({ type: 'Icon', icon: 'warning', altText: 'Warning' }, {})
    expect(html).to.include('role="img" aria-label="Warning"')
    expect(html).to.not.include('aria-hidden')
  })

  it('size picks from the icon sizes', function () {
    const sizes = { small: '20px', default: '32px', large: '48px', extraLarge: '64px', unknown: '32px' }
    for (const [size, px] of Object.entries(sizes)) {
      expect(Icon({ type: 'Icon', icon: 'home', size }, {}), size).to.include(`size="${px}"`)
    }
  })
})
