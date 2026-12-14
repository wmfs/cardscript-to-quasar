/* eslint-env mocha */

'use strict'
const cardscriptToQuasar = require('./../lib/')
const builders = require('./../lib/builders')
const chai = require('chai')
const expect = chai.expect

const build = definition => builders[definition.type].conversionFunction(definition, {}, 0)
const card = body => cardscriptToQuasar({ type: 'AdaptiveCard', body }).template

describe('Shared input layout (sc-34877)', function () {
  it('puts label, hint and error message above a bordered input', function () {
    const html = build({ type: 'Input.Text', id: 'name', title: 'Full name', subtitle: 'As on your passport' })
    const order = ['class="form-label"', 'class="form-hint"', 'class="form-error-message"', '<q-input']
      .map(s => html.indexOf(s))
    expect(order.every(i => i > -1)).to.equal(true)
    expect([...order].sort((a, b) => a - b)).to.eql(order)
    expect(html).to.include('class="form-group')
    expect(html).to.include(':class="{ \'form-group--error\': (v$.data.name ? v$.data.name.$error : false) }"')
    expect(html).to.include('<label class="form-label" for="cardscript-input-name">Full name</label>')
    expect(html).to.include('id="cardscript-input-name-hint"')
    expect(html).to.include('{{ fieldErrorMessage(\'name\') }}')
    expect(html).to.include(' outlined hide-bottom-space ')
    expect(html).to.include('for="cardscript-input-name"')
    expect(html).to.include(':aria-describedby="(v$.data.name ? v$.data.name.$error : false) ? \'cardscript-input-name-hint cardscript-input-name-error\' : \'cardscript-input-name-hint\'"')
  })

  it('no longer uses Quasar\'s error message under the input', function () {
    for (const type of ['Input.Text', 'Input.Email', 'Input.Name', 'Input.TelephoneNumber', 'Input.Number', 'Input.Date', 'Input.DateTime', 'Input.Time', 'Input.ChoiceSet']) {
      const html = build({ type, id: 'a', title: 'A', choices: [] })
      expect(html, type).to.not.include(':error-message')
      expect(html, type).to.include('class="form-error-message"')
    }
  })

  it('validates when the user leaves a field they have typed in', function () {
    const html = build({ type: 'Input.Number', id: 'age' })
    expect(html).to.include('@blur="v$.data.age && ![null, undefined, \'\'].includes(v$.data.age.$model) && v$.data.age.$touch()"')
  })

  it('sets a width', function () {
    expect(build({ type: 'Input.Text', id: 'pc', width: 'postcode' })).to.include('class="input-width-postcode"')
    expect(build({ type: 'Input.Number', id: 'n', width: 10 })).to.include('input-width-10')
    expect(build({ type: 'Input.Text', id: 'a', width: 'full' })).to.not.include('input-width')
    expect(build({ type: 'Input.Text', id: 'a', width: 'huge' })).to.not.include('input-width')
  })

  it('labels radios and checkboxes as a group, not one input', function () {
    const html = build({ type: 'Input.ChoiceSet', id: 'c', title: 'Colour', style: 'expanded', isMultiSelect: true, choices: [] })
    expect(html).to.include('<span class="form-label">Colour</span>')
    expect(html).to.not.include('<label class="form-label"')
    expect(html).to.not.include('@blur')
    expect(html.indexOf('Select all that apply.')).to.be.below(html.indexOf('form-error-message'))
  })

  it('keeps the GDS date layout until sc-34894', function () {
    expect(build({ type: 'Input.Date', id: 'd', theme: 'GDS' })).to.not.include('form-group')
  })
})

describe('Error summary (sc-34877)', function () {
  it('lists the card\'s inputs in order, with their titles', function () {
    const html = card([
      { type: 'Input.Text', id: 'name', title: 'Name' },
      { type: 'Container', items: [{ type: 'Input.Number', id: 'age', title: 'How old are you?' }] },
      { type: 'TextBlock', text: 'Not an input' }
    ])
    expect(html.indexOf('id="cardscript-error-summary"')).to.be.below(html.indexOf('CARDSCRIPT_name'))
    expect(html).to.include('There is a problem')
    expect(html).to.include('[{&quot;id&quot;:&quot;name&quot;,&quot;prefix&quot;:&quot;Name: &quot;},{&quot;id&quot;:&quot;age&quot;,&quot;prefix&quot;:&quot;How old are you? &quot;}]')
    expect(html).to.include('@click.prevent="focusField(f.id)"')
  })

  it('only shows after a failed submit', function () {
    expect(card([{ type: 'Input.Text', id: 'a' }])).to.include('v-if="invalidFields && Object.keys(invalidFields).length > 0 &&')
  })

  it('is left out of cards with no inputs', function () {
    expect(card([{ type: 'TextBlock', text: 'Hello' }])).to.not.include('error-summary')
  })
})
