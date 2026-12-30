/* eslint-env mocha */

'use strict'
const cardscriptToQuasar = require('./../lib/')
const chai = require('chai')
const expect = chai.expect
const { simple, complex } = require('@wmfs/cardscript-examples')

describe('Run some Cardscript-to-Quasar conversions', function () {
  it('should convert simple example', function () {
    const quasarTemplate = cardscriptToQuasar(simple)
    expect(quasarTemplate.template).to.be.a('string')
    console.log(quasarTemplate)
  })

  it('should convert complex example', function () {
    const quasarTemplate = cardscriptToQuasar(complex)
    expect(quasarTemplate.template).to.be.a('string')
    console.log(quasarTemplate)
  })

  // it('should convert kitchenSink example', function () {
  //   const quasarTemplate = cardscriptToQuasar(examples.kitchenSink)
  //   expect(quasarTemplate.template).to.be.a('string')
  //   console.log(quasarTemplate)
  // })
  //
  // it('should convert subView example', function () {
  //   const quasarTemplate = cardscriptToQuasar(examples.subView)
  //   expect(quasarTemplate.template).to.be.a('string')
  //   console.log(quasarTemplate)
  // })
})

describe('Card actions (sc-35216)', function () {
  it('wraps the card\'s own actions in card-actions, so the host app can keep them on screen', function () {
    const { template } = cardscriptToQuasar({
      type: 'AdaptiveCard',
      body: [{ type: 'TextBlock', text: 'Hello' }],
      actions: [{ type: 'Action.Submit', title: 'Save' }]
    })
    expect(template).to.match(/<div class="card-actions q-mt-md">\s*<q-btn label="Save"/)
  })

  it('leaves out card-actions when the card has no actions', function () {
    const { template } = cardscriptToQuasar({ type: 'AdaptiveCard', body: [{ type: 'TextBlock', text: 'Hello' }] })
    expect(template).to.not.include('card-actions')
  })

  it('does not add card-actions to an ActionSet in the body', function () {
    const { template } = cardscriptToQuasar({
      type: 'AdaptiveCard',
      body: [{ type: 'ActionSet', actions: [{ type: 'Action.Submit', title: 'Go' }] }]
    })
    expect(template).to.not.include('card-actions')
  })
})

describe('Problem count in the card actions (sc-35216)', function () {
  const card = {
    type: 'AdaptiveCard',
    body: [{ type: 'Input.Text', id: 'name', title: 'Name', isRequired: true }],
    actions: [{ type: 'Action.Submit', title: 'Save' }]
  }

  it('puts the problem count before the card\'s actions, shown with the error summary', function () {
    const { template } = cardscriptToQuasar(card)
    expect(template).to.match(/<div class="card-actions q-mt-md"><template v-for="problems in \[[^"]*\]" :key="'problems'"><div v-if="invalidFields && [^"]*" class="card-actions__problems">/)
    expect(template).to.include('focusField(problems[0])')
    expect(template).to.include('href="#cardscript-error-summary"')
    expect(template).to.include('Go to next')
    expect(template).to.include('focusField(')
  })

  it('escapes quotes, & and < in field ids, so they cannot break the template', function () {
    const { template } = cardscriptToQuasar({
      type: 'AdaptiveCard',
      body: [{ type: 'Input.Text', id: 'o\'k"x&y<z', title: 'Name', isRequired: true }],
      actions: [{ type: 'Action.Submit', title: 'Save' }]
    })
    expect(template).to.include("['o\\'k&quot;x&amp;y&lt;z']")
  })

  it('doesn\'t count fields that are hidden, the same as the summary', function () {
    const { template } = cardscriptToQuasar({
      type: 'AdaptiveCard',
      body: [
        { type: 'Input.Text', id: 'shown', title: 'Shown', validation: { required: true } },
        { type: 'Container', showWhen: 'data.more', items: [{ type: 'Input.Text', id: 'hidden', title: 'Hidden', validation: { required: true } }] }
      ],
      actions: [{ type: 'Action.Submit', title: 'Submit' }]
    })
    const count = template.match(/<template v-for="problems in \[([^"]*)\]" :key="'problems'">/)[1]
    expect(count).to.include("'hidden'")
    expect(count).to.include('data.more')
  })

  it('leaves it out when the card has no inputs to check', function () {
    const { template } = cardscriptToQuasar({
      type: 'AdaptiveCard',
      body: [{ type: 'TextBlock', text: 'Hello' }],
      actions: [{ type: 'Action.Submit', title: 'Save' }]
    })
    expect(template).to.not.include('card-actions__problems')
  })
})
