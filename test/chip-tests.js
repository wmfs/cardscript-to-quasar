/* eslint-env mocha */

'use strict'
const Chip = require('./../lib/builders/Chip')
const chai = require('chai')
const expect = chai.expect

describe('badge construction tests', function () {
  it('just text', function () {
    const badge = Chip({
      style: 'badge',
      icon: null,
      text: 'TEXT'
    }, null)
    expect(badge).to.eql('<q-badge multi-line class="space-ma-1">TEXT</q-badge>')
  })

  it('icon and text', function () {
    const badge = Chip({
      style: 'badge',
      icon: 'repeat',
      text: 'TEXT'
    }, null)
    expect(badge).to.eql('<q-badge multi-line class="space-ma-1">TEXT<q-icon name="repeat"></q-icon></q-badge>')
  })
})

describe('tag spacing (sc-34748)', function () {
  it('even space around a tag when spacing is not set', function () {
    expect(Chip({ text: 'TEXT', spacing: null }, null)).to.include('<q-chip class="space-ma-1 chip-outlined">')
    expect(Chip({ style: 'badge', text: 'TEXT' }, null)).to.include('class="space-ma-1"')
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
      expect(Chip({ style: 'badge', text: 'TEXT', spacing }, null)).to.include(`class="${expected} space-mx-1"`)
      expect(Chip({ text: 'TEXT', spacing }, null)).to.include(`class="${expected} space-mx-1 chip-outlined"`)
    }
  })

  it('ignores topSpacing, which is retired', function () {
    expect(Chip({ style: 'badge', text: 'TEXT', topSpacing: 'none' }, null)).to.include('class="space-ma-1"')
  })
})
