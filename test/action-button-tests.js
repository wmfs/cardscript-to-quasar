/* eslint-env mocha */

'use strict'
const chai = require('chai')
const expect = chai.expect
const Action = require('./../lib/builders/Action-template')
const EndCardList = require('./../lib/builders/EndCardList')
const cardListTracker = require('./../lib/utils/card-list-tracker')
const { styleName } = require('./../lib/utils/button-style')

const button = (def, options = {}) => Action({ title: 'Go', ...def }, options)

describe('Action buttons: style, icon and tooltip (sc-34933)', () => {
  it('maps each style to the design system button', () => {
    const looks = {
      start: 'no-caps unelevated color="ok" text-color="white"',
      primary: 'no-caps unelevated color="brand" text-color="white"',
      secondary: 'no-caps unelevated outline color="brand"',
      quiet: 'no-caps unelevated flat color="link"',
      warning: 'no-caps unelevated color="danger" text-color="white"'
    }
    for (const [style, look] of Object.entries(looks)) {
      const html = button({ type: 'Action.PushCard', style })
      expect(html, style).to.include(`class="q-mb-sm q-mr-sm action-btn action-btn--${style}"`)
      expect(html, style).to.include(look)
    }
  })

  it('keeps the Adaptive Cards names: positive is start, standard is secondary', () => {
    expect(styleName({ style: 'positive' })).to.equal('start')
    expect(styleName({ style: 'standard' })).to.equal('secondary')
  })

  it('defaults: Submit start, Cancel and tab moves secondary, the rest primary', () => {
    expect(styleName({ type: 'Action.Submit' })).to.equal('start')
    expect(styleName({ type: 'Action.Cancel' })).to.equal('secondary')
    expect(styleName({ type: 'Action.NextTab' })).to.equal('secondary')
    expect(styleName({ type: 'Action.PreviousTab' })).to.equal('secondary')
    expect(styleName({ type: 'Action.OpenUrl' })).to.equal('primary')
    expect(styleName({ type: 'Action.Submit', style: 'nonsense' })).to.equal('start')
  })

  it('color changes the colour but keeps the style', () => {
    expect(button({ type: 'Action.Cancel', style: 'secondary', color: 'danger' })).to.include('action-btn--secondary action-btn--coloured"').and.include('outline color="danger"')
    expect(button({ type: 'Action.Cancel', color: 'danger' })).to.include('color="danger" text-color="white"')
  })

  it('shows an icon before the title', () => {
    expect(button({ type: 'Action.PrintCard', icon: 'print', title: 'Print' })).to.include('label="Print" icon="print"')
  })

  it('an icon with no title is a round icon button named by its tooltip', () => {
    const html = button({ type: 'Action.PrintCard', icon: 'print', title: undefined, tooltip: 'Print this card' })
    expect(html).to.include('round aria-label="Print this card"')
    expect(html).to.not.match(/ label="/)
    expect(html).to.include('<q-tooltip')
    expect(button({ type: 'Action.PrintCard', icon: 'print', title: undefined })).to.include('aria-label="Print"')
    expect(button({ type: 'Action.CopyToClipboard', icon: 'content_copy', title: undefined })).to.include('aria-label="Content copy"')
  })

  it('a tooltip shows on hover and never opens a popup that would stop a tap pressing the button', () => {
    const html = button({ type: 'Action.Submit', tooltip: 'Sends it to the duty officer' })
    expect(html).to.include('aria-description="Sends it to the duty officer"')
    expect(html).to.include('<q-tooltip')
    expect(html).to.not.include('q-popup-proxy')
    expect(html).to.not.include('$q.platform.is.desktop')
  })

  it('list and dropdown actions take a tooltip, and warning makes them red', () => {
    const html = Action({ type: 'Action.PushCard', title: 'Delete audit', style: 'warning', tooltip: 'Cannot be undone', stateMachineName: 'a' }, { ActionSet: true, ActionStyle: 'dropdown' })
    expect(html).to.include('text-danger')
    expect(html).to.include('aria-description="Cannot be undone"')
    expect(html).to.include('<q-tooltip')
    expect(html).to.not.include('q-popup-proxy')
    const plain = Action({ type: 'Action.PushCard', title: 'Open', style: 'secondary', stateMachineName: 'a' }, { ActionSet: true, ActionStyle: 'list' })
    expect(plain).to.not.include('text-danger')
  })

  it('marks a custom colour so the host app can keep it', () => {
    expect(button({ type: 'Action.Cancel', color: 'danger' })).to.include('action-btn--coloured')
    expect(button({ type: 'Action.Cancel', color: 'standard' })).to.not.include('action-btn--coloured')
    expect(button({ type: 'Action.Cancel' })).to.not.include('action-btn--coloured')
  })

  it('list and dropdown actions show their icon', () => {
    const html = Action({ type: 'Action.PushCard', title: 'Open', icon: 'open_in_new', stateMachineName: 'a' }, { ActionSet: true, ActionStyle: 'list' })
    expect(html).to.include('<q-item-section avatar><q-icon name="open_in_new"')
  })

  it('CardList dialog actions use the same styles', () => {
    cardListTracker.addCardList('cl1')
    const html = EndCardList({ actions: [{ type: 'Action.Cancel', title: 'Close' }, { type: 'Action.Submit', title: 'Add', style: 'primary' }] }, {})
    expect(html).to.match(/action-btn--secondary".*outline color="brand"/)
    expect(html).to.match(/action-btn--primary".*color="brand" text-color="white"/)
  })
})
