/* eslint-env mocha */

'use strict'
const cardscriptToQuasar = require('./../lib/')
const builders = require('./../lib/builders')
const { shownWhen } = require('@wmfs/cardscript-schema').visibility
const chai = require('chai')
const expect = chai.expect

const build = definition => builders['Input.ChoiceSet'].conversionFunction({ type: 'Input.ChoiceSet', id: 'pets', ...definition }, {}, 0)
const card = body => cardscriptToQuasar({ body }).template
const attribute = (html, name) => html.match(new RegExp(` ${name}="([^"]*)"`))[1].replace(/&quot;/g, '"')
const choices = [{ title: 'Cat', value: 'CAT' }, { title: 'Dog', value: 'DOG' }]

describe('Input.ChoiceSet choices (sc-34906)', function () {
  it('names each radio and checkbox by its own text, and describes it by its hint', function () {
    for (const definition of [{ style: 'expanded' }, { isMultiSelect: true }]) {
      const html = build({ ...definition, choices })
      expect(html).to.include(':aria-labelledby="\'cardscript-input-pets-option-\' + idx"')
      expect(html).to.include('<span :id="\'cardscript-input-pets-option-\' + idx">{{ opt.label }}</span>')
      expect(html).to.include(':aria-describedby="opt.subtitle || opt.sublabel ? \'cardscript-input-pets-option-\' + idx + \'-hint\' : undefined"')
      expect(html).to.include(':id="\'cardscript-input-pets-option-\' + idx + \'-hint\'" class="form-hint"')
    }
  })

  it('has a divider above a choice, hidden with it', function () {
    expect(build({ style: 'expanded', choices })).to.match(/<div v-if="opt\.divider && \(opt\.disable [^"]*\)" class="choice-divider">\{\{ opt\.divider \}\}<\/div><label /)
  })
})

describe('Input.ChoiceSet noneOption (sc-34906)', function () {
  // The answer after an option is ticked or unticked, as Vue would run it. Quasar gives the new list,
  // with the newest choice at the end
  const change = (definition, val) => {
    const handler = attribute(build({ isMultiSelect: true, choices, ...definition }), '@update:model-value')
    const data = { pets: [] }
    const actions = []
    new Function('data', 'action', `return ${handler}`)(data, (name, config) => actions.push(config))(val) // eslint-disable-line no-new-func
    expect(actions[0].val).to.eql(data.pets)
    return data.pets
  }

  it('is off unless asked for, and ignored on a single choice', function () {
    for (const html of [
      build({ isMultiSelect: true, choices }),
      build({ isMultiSelect: true, noneOption: false, choices }),
      build({ style: 'expanded', noneOption: true, choices })
    ]) {
      expect(html).to.not.include('None of these')
      expect(html).to.include('v-model="data.pets"')
    }
  })

  for (const style of ['expanded', 'compact']) {
    it(`clears the other choices, and is cleared by them (${style})`, function () {
      const none = { noneOption: true, style }
      expect(change(none, ['CAT', 'DOG', 'NONE'])).to.eql(['NONE'])
      expect(change(none, ['NONE', 'DOG'])).to.eql(['DOG'])
      expect(change(none, ['NONE'])).to.eql(['NONE'])
      expect(change(none, ['CAT', 'DOG'])).to.eql(['CAT', 'DOG'])
      expect(change(none, [])).to.eql([])
      expect(change(none, null)).to.equal(null)
    })
  }

  it('sorts out an old answer that has both, on the next change', function () {
    expect(change({ noneOption: true }, ['NONE', 'CAT', 'DOG'])).to.eql(['CAT', 'DOG'])
  })

  it('comes last, after "or", with its own text if set', function () {
    const options = definition => {
      const html = build({ isMultiSelect: true, choices, ...definition })
      const list = attribute(html, 'v-for').replace('(opt, idx) in ', '')
      return new Function('lists', `return ${list}`)({ pets: [{ label: 'Cat', value: 'CAT' }] }) // eslint-disable-line no-new-func
    }
    expect(options({ noneOption: true })).to.eql([
      { label: 'Cat', value: 'CAT' },
      { label: 'None of these', value: 'NONE', divider: 'or' }
    ])
    const odd = 'N/A ("none" & <b>it\'s</b>) {{ x }}'
    expect(options({ noneOption: { title: odd, value: odd, divider: '' } })[1]).to.eql({ label: odd, value: odd, divider: '' })
    expect(change({ noneOption: { value: odd } }, ['CAT', odd])).to.eql([odd])
  })

  it('works on options from data, before they have loaded', function () {
    const html = build({ isMultiSelect: true, noneOption: true, choicesPath: 'data.options' })
    expect(attribute(html, 'v-for')).to.include('...(data.options || [])')
  })
})

describe('Follow-ups shown under a choice (sc-34906)', function () {
  const other = { type: 'Input.Text', id: 'petsOther', title: 'Which pet?', showWhen: "data.pets === 'OTHER'", showUnder: { id: 'pets', value: 'OTHER' } }
  const set = { type: 'Input.ChoiceSet', id: 'pets', title: 'Pets', style: 'expanded', choices: [...choices, { title: 'Other', value: 'OTHER' }] }
  const count = (html, text) => html.split(text).length - 1

  it('puts the input under its radio, outside the radio\'s label, once', function () {
    const html = card([set, other])
    expect(html).to.include('</label><div v-if="(opt.value === &quot;OTHER&quot;) && ([].concat(data.pets).includes(\'OTHER\') && (data.pets === \'OTHER\'))" class="choice-reveal"><template v-if="[].concat(data.pets).includes(\'OTHER\') && (data.pets === \'OTHER\')"><div id="CARDSCRIPT_petsOther"')
    expect(html.indexOf('CARDSCRIPT_petsOther')).to.be.below(html.indexOf('</fieldset>'))
    expect(count(html, 'id="CARDSCRIPT_petsOther"')).to.equal(1)
  })

  it('puts it below a dropdown, outside the question\'s form-group', function () {
    const html = card([{ ...set, style: 'compact' }, other])
    expect(html).to.include('</q-select></div><div v-if="([].concat(data.pets).includes(\'OTHER\') && (data.pets === \'OTHER\'))" class="choice-reveal">')
  })

  it('takes several under one choice, in card order', function () {
    const html = card([set, other, { type: 'Input.Number', id: 'age', showUnder: { id: 'pets', value: 'OTHER' } }])
    expect(count(html, 'class="choice-reveal"')).to.equal(2)
    expect(html.indexOf('CARDSCRIPT_petsOther')).to.be.below(html.indexOf('CARDSCRIPT_age'))
  })

  it('takes follow-ups of follow-ups', function () {
    const breed = { type: 'Input.ChoiceSet', id: 'breed', style: 'expanded', choices: [{ title: 'Other', value: 'OTHER' }], showWhen: "data.pets === 'DOG'", showUnder: { id: 'pets', value: 'DOG' } }
    const breedOther = { type: 'Input.Text', id: 'breedOther', showWhen: "data.breed === 'OTHER'", showUnder: { id: 'breed', value: 'OTHER' } }
    const body = [set, breed, breedOther]
    const html = card(body)
    expect(html).to.match(/CARDSCRIPT_pets".*CARDSCRIPT_breed".*CARDSCRIPT_breedOther".*<\/fieldset>.*<\/fieldset>/s)
    for (const id of ['breed', 'breedOther']) expect(count(html, `id="CARDSCRIPT_${id}"`), id).to.equal(1)
    // Hidden with the question above it, so the error summary never lists it then
    expect(shownWhen(body)).to.eql({
      breed: ["[].concat(data.pets).includes('DOG') && (data.pets === 'DOG')"],
      breedOther: ["[].concat(data.pets).includes('DOG') && (data.pets === 'DOG')", "[].concat(data.breed).includes('OTHER') && (data.breed === 'OTHER')"]
    })
  })

  it('works inside containers and card lists', function () {
    for (const wrap of [
      items => ({ type: 'Container', items }),
      items => ({ type: 'CardList', id: 'list', card: { type: 'AdaptiveCard', body: items, actions: [] } })
    ]) {
      const html = card([wrap([set, other])])
      expect(html.indexOf('CARDSCRIPT_petsOther')).to.be.below(html.indexOf('</fieldset>'))
      expect(count(html, 'id="CARDSCRIPT_petsOther"')).to.equal(1)
    }
  })

  it('keeps the error summary in card order', function () {
    const html = card([set, other, { type: 'Input.Text', id: 'last' }])
    const ids = [...html.match(/v-for="f in (\[.*?\])"/)[1].matchAll(/&quot;id&quot;:&quot;(\w+)&quot;/g)].map(m => m[1])
    expect(ids).to.eql(['pets', 'petsOther', 'last'])
  })

  it('shows an input it can\'t place where it is in the card, on the same condition', function () {
    for (const [body, id] of [
      [[set, { ...other, showUnder: { id: 'pets', value: 'NOPE' } }], 'NOPE'],
      [[other, set], 'OTHER'],
      [[{ type: 'Container', items: [set] }, other], 'OTHER']
    ]) {
      const html = card(body)
      expect(html).to.include(`<template v-if="[].concat(data.pets).includes('${id}') && (data.pets === 'OTHER')"><div id="CARDSCRIPT_petsOther"`)
      expect(html).to.not.include('choice-reveal')
    }
  })

  describe('without showWhen', function () {
    const plain = { type: 'Input.Text', id: 'petsOther', showUnder: { id: 'pets', value: 'OTHER' } }
    const run = (condition, data, internals) => new Function('data', 'internals', `return ${condition}`)(data, internals) // eslint-disable-line no-new-func
    const condition = body => shownWhen(body).petsOther[0]

    it('shows while its choice is selected, for one answer or several', function () {
      expect(card([set, plain])).to.include('class="choice-reveal"><template v-if="[].concat(data.pets).includes(\'OTHER\')"><div id="CARDSCRIPT_petsOther"')
      const shows = pets => run(condition([set, plain]), { pets })
      for (const yes of ['OTHER', ['CAT', 'OTHER']]) expect(shows(yes), yes).to.equal(true)
      for (const no of ['CAT', ['CAT'], [], null, undefined, '']) expect(shows(no), no).to.equal(false)
    })

    it('needs showWhen as well if there is one', function () {
      const both = condition([set, { ...plain, showWhen: 'data.a || data.b' }])
      expect(run(both, { pets: 'OTHER', a: true })).to.equal(true)
      expect(run(both, { pets: 'CAT', b: true })).to.equal(false)
      expect(!!run(both, { pets: 'OTHER' })).to.equal(false)
    })

    it('takes true, false and null, and any text', function () {
      for (const value of [true, false, null, 3, 'it\'s "odd" \\ \\" <b> & {{ x }}']) {
        const body = [{ ...set, choices: [{ title: 'X', value }] }, { ...plain, showUnder: { id: 'pets', value } }]
        const c = condition(body)
        expect(c).to.not.match(/["<>&]|\{\{/)
        expect(run(c, { pets: value })).to.equal(true)
        expect(run(c, { pets: 'no' })).to.equal(false)
        expect(card(body)).to.include(`<template v-if="${c}">`)
      }
    })

    it('uses the card list\'s data inside a card list', function () {
      const html = card([{ type: 'CardList', id: 'list', card: { type: 'AdaptiveCard', body: [set, plain], actions: [] } }])
      expect(html).to.include('<template v-if="[].concat(internals.currentCardListData.list.pets).includes(\'OTHER\')">')
    })

    it('is hidden with the question above it in the error summary', function () {
      const breed = { type: 'Input.ChoiceSet', id: 'breed', choices: [{ title: 'Other', value: 'OTHER' }], showUnder: { id: 'pets', value: 'DOG' } }
      const breedOther = { type: 'Input.Text', id: 'breedOther', showUnder: { id: 'breed', value: 'OTHER' } }
      expect(shownWhen([set, breed, breedOther]).breedOther).to.eql([
        "[].concat(data.pets).includes('DOG')",
        "[].concat(data.breed).includes('OTHER')"
      ])
    })
  })

  it('has the conditions of the question above it, the right one of two with the same id', function () {
    const second = { ...set, showWhen: '!data.a' }
    expect(shownWhen([{ ...set, showWhen: 'data.a', choices }, second, { type: 'Input.Text', id: 'petsOther', showUnder: { id: 'pets', value: 'OTHER' } }]).petsOther)
      .to.eql(['!data.a', "[].concat(data.pets).includes('OTHER')"])
  })

  it('uses the right one of two questions with the same id', function () {
    const first = { ...set, showWhen: 'data.a', choices }
    const html = card([first, { ...set, showWhen: '!data.a' }, other])
    expect(html.lastIndexOf('<fieldset')).to.be.below(html.indexOf('CARDSCRIPT_petsOther'))
    expect(count(html, 'class="choice-reveal"')).to.equal(1)
  })

  it('lists a field used twice in the error summary while either one shows', function () {
    const notes = showWhen => ({ type: 'Input.Text', id: 'notes', title: 'Notes', showWhen })
    expect(card([notes('data.a'), notes('!data.a')])).to.include('&quot;notes&quot;: !!((((data.a)) || ((!data.a))))')
  })
})
