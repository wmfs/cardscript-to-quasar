/* eslint-env mocha */

'use strict'
const cardscriptToQuasar = require('./../lib')
const chai = require('chai')
const expect = chai.expect

const row = (extra = {}) => ({
  type: 'TaskListItem',
  showWhen: 'data.readOnly !== true',
  items: [
    { type: 'ActionSet', actions: [{ type: 'Action.PushCard', title: 'Complete outcome', stateMachineName: 'test_outcome_1_0' }] },
    { type: 'TextBlock', text: 'Checked by someone' }
  ],
  status: [
    { type: 'Chip', style: 'badge', text: 'Missing risk factors', color: 'warning', showWhen: 'data.incomplete' },
    { type: 'Chip', style: 'badge', text: 'Complete', color: 'good', showWhen: '!data.incomplete' }
  ],
  ...extra
})

const render = element => cardscriptToQuasar({ type: 'AdaptiveCard', body: [element] }).template

describe('TaskListItem (sc-35349)', function () {
  it('puts the link and its status on one row, with the tag column sized to its text', function () {
    const html = render(row())
    expect(html).to.include('<div v-if="data.readOnly !== true" class="task-list-item" style="display: grid; grid-template-columns: minmax(0, 1fr) auto;')
    expect(html).to.include('border-bottom: 1px solid var(--colour-border, #b1b4b6)')
    expect(html).to.include('class="task-list-item__status" style="grid-column: 2; grid-row: 1;')
    expect(html).to.include('white-space: nowrap')
  })

  it('reads the link, then its status, then the hint', function () {
    const html = render(row())
    const link = html.indexOf('Complete outcome')
    const status = html.indexOf('Missing risk factors')
    const hint = html.indexOf('Checked by someone')
    expect(link).to.be.above(-1)
    expect(status).to.be.above(link)
    expect(hint).to.be.above(status)
    expect(html).to.include('class="task-list-item__hint" style="grid-column: 1; grid-row: 2;')
  })

  it('keeps each status showWhen, and the tag never breaks mid-word', function () {
    const html = render(row())
    expect(html).to.include('v-if="data.incomplete"')
    expect(html).to.include('v-if="!data.incomplete"')
    const status = html.slice(html.indexOf('task-list-item__status'))
    expect(status).not.to.include('multi-line')
  })

  it('still lets badges elsewhere wrap', function () {
    const html = render({ type: 'Chip', style: 'badge', text: 'Elsewhere' })
    expect(html).to.include('multi-line')
  })

  it('leaves out the status and hint parts when there are none', function () {
    const html = render(row({ status: undefined, items: [row().items[0]] }))
    expect(html).not.to.include('task-list-item__status')
    expect(html).not.to.include('task-list-item__hint')
    expect(html).to.include('task-list-item__link')
  })

  it('keeps a title shown in place of the link in the link part', function () {
    const title = { type: 'TextBlock', text: 'Plain title', showWhen: '!data.answer' }
    const html = render(row({ items: [title, ...row().items] }))
    const link = html.slice(html.indexOf('task-list-item__link'), html.indexOf('task-list-item__status'))
    expect(link).to.include('Plain title')
    expect(link).to.include('Complete outcome')
    expect(html.slice(html.indexOf('task-list-item__hint'))).to.include('Checked by someone')
  })

  it('adds an id', function () {
    expect(render(row({ id: 'outcome' }))).to.include('id="CARDSCRIPT_outcome"')
  })
})
