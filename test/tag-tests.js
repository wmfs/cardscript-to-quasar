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
    expect(Tag({ type: 'Tag', text: 'TEXT', icon: 'repeat', colour: 'ok' }, null))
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
    for (const [colour, tint] of Object.entries(tints)) {
      expect(Tag({ type: 'Tag', text: colour, colour }, null), colour).to.include(`status-tag ${tint}"`)
    }
  })

  it('has no tooltip repeating the text', function () {
    expect(Tag({ type: 'Tag', text: 'TEXT' }, null)).to.not.include('q-tooltip')
  })

  it('shows when showWhen is true', function () {
    expect(Tag({ type: 'Tag', text: 'TEXT', showWhen: 'data.a' }, null)).to.match(/^<template v-if="data.a"><span/)
  })

  it('ignores the old color attribute: colour is the attribute', function () {
    expect(Tag({ type: 'Tag', text: 'TEXT', color: 'ok' }, null)).to.include('bg-neutral-container')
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
      tags: [{ text: 'Open', colour: 'ok' }, { text: 'Overdue', colour: 'danger', icon: 'warning', showWhen: 'data.late' }]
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
    const html = TagGroup({ type: 'TagGroup', tags: [{ text: 'A', spacing: 'large' }, { colour: 'ok' }, null] }, null)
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
