/* eslint-env mocha */

const expect = require('chai').expect
const cardscriptToQuasar = require('./../lib')

const build = (...body) => cardscriptToQuasar({ type: 'AdaptiveCard', body }).template
const TYPES = ['Input.Date', 'Input.DateTime', 'Input.Time']

describe('Dates and times (sc-34894)', () => {
  it('one box to type in, with a label, an example and the error message', () => {
    for (const type of TYPES) {
      const html = build({ type, id: 'd', title: 'Visit', subtitle: 'When you got there' })
      expect(html, type).to.include('<cardscript-date-input')
      expect(html).to.include('<label class="form-label" for="cardscript-input-d">Visit</label>')
      expect(html).to.include('<div id="cardscript-input-d-hint-2" class="form-hint">For example, ')
      expect(html).to.include("? 'cardscript-input-d-hint cardscript-input-d-hint-2 cardscript-input-d-error' : 'cardscript-input-d-hint cardscript-input-d-hint-2'")
      expect(html).to.include(' for="cardscript-input-d"')
      expect(html).to.not.include('readonly')
    }
  })

  it('updates the answer, and only tells the card about a real date', () => {
    const html = build({ type: 'Input.DateTime', id: 'd', onChangeResetDataPaths: [['data.other', null]] })
    expect(html).to.include(':model-value="data.d" @update:model-value="val => (data.d = val)"')
    expect(html).to.match(/@entered="val => \(action\('DateTimeEntry', { val, dataPath: 'data\.d', resetDataPaths: \[\s*\[\s*'data\.other',\s*null\s*\]\s*\] }\)\)"/)
  })

  it('keeps something unfinished beside the answer, and checks it when the user leaves', () => {
    for (const style of ['picker', 'boxes']) {
      const html = build({ type: 'Input.Date', id: 'd', style })
      expect(html, style).to.include(':typed="data.d_$TYPED" @update:typed="val => (data.d_$TYPED = val)"')
      expect(html, style).to.include("@blur=\"v$.data.d && (![null, undefined, ''].includes(v$.data.d.$model) || data.d_$TYPED) && v$.data.d.$touch()\"")
    }
  })

  it('passes the limits on as they are in the card, for the host to work out', () => {
    const html = build({ type: 'Input.DateTime', id: 'd', min: '$.from', max: '$NOW', withSeconds: true })
    expect(html).to.include(':field="{&quot;type&quot;:&quot;Input.DateTime&quot;,&quot;min&quot;:&quot;$.from&quot;,&quot;max&quot;:&quot;$NOW&quot;,&quot;withSeconds&quot;:true}" :data="data"')
  })

  it('names its buttons after the field, whatever is in the title', () => {
    expect(build({ type: 'Input.Date', id: 'd', title: 'Date "served"' })).to.include(':label="&quot;Date \\&quot;served\\&quot;&quot;"')
    expect(build({ type: 'Input.Date', id: 'd', title: 'Date of {{ data.kind }}' })).to.include(':label="[&quot;Date of &quot;,(data.kind)].join(\'\')"')
    expect(build({ type: 'Input.Date', id: 'd' })).to.not.include(':label=')
  })

  it('clearable only when the card says so', () => {
    for (const type of TYPES) {
      expect(build({ type, id: 'd', clearable: true }), type).to.match(/ clearable[ >]/)
      expect(build({ type, id: 'd' }), type).to.not.include('clearable')
    }
  })

  it('style boxes is a fieldset, with the title as its legend', () => {
    for (const type of ['Input.Date', 'Input.DateTime']) {
      const html = build({ type, id: 'dob', style: 'boxes', title: 'Date of birth', subtitle: 'As on their record' })
      expect(html, type).to.include('<fieldset id="CARDSCRIPT_dob"')
      expect(html).to.include('<legend class="form-label-row"><span class="form-label" id="cardscript-input-dob-label">Date of birth</span></legend>')
      expect(html).to.include('<cardscript-date-boxes for="cardscript-input-dob" :invalid="(v$.data.dob ? v$.data.dob.$error : false)"')
      expect(html).to.include("? 'cardscript-input-dob-hint cardscript-input-dob-error' : 'cardscript-input-dob-hint'")
      expect(html).to.include('v$.data.dob.$touch()')
      expect(html).to.not.include('For example')
    }
  })

  it('there are no boxes for a time', () => {
    expect(build({ type: 'Input.Time', id: 't', style: 'boxes' })).to.include('<cardscript-date-input')
  })

  it('fills in a birthday only in boxes', () => {
    expect(build({ type: 'Input.Date', id: 'd', style: 'boxes', autocomplete: 'bday' })).to.include('autocomplete="bday"')
    expect(build({ type: 'Input.Date', id: 'd', autocomplete: 'bday' })).to.not.include('autocomplete')
  })

  it('uses the list\'s own data in a card list', () => {
    const html = build({ type: 'CardList', id: 'visits', card: { type: 'AdaptiveCard', body: [{ type: 'Input.Date', id: 'd' }] } })
    expect(html).to.include(':model-value="internals.currentCardListData.visits.d"')
    expect(html).to.include("dataPath: 'internals.currentCardListData.visits.d'")
  })
})

describe('Date range (sc-34894)', () => {
  const range = { type: 'Input.DateRange', id: 'r', startId: 'from', endId: 'to', title: 'Dates' }

  it('one field, named by its title, that saves two answers', () => {
    const html = build({ ...range, max: '$TODAY', maxDays: 31, clearable: true })
    expect(html).to.include('<span class="form-label" id="cardscript-input-r-label">Dates</span>')
    expect(html).to.include('labelled-by="cardscript-input-r-label"')
    expect(html).to.include(':start="data.from" :end="data.to" @change="({ start, end }) => { data.from = start; data.to = end }"')
    expect(html).to.include('&quot;max&quot;:&quot;$TODAY&quot;,&quot;maxDays&quot;:31}"')
    expect(html).to.match(/<cardscript-date-range [^\n]* clearable/)
  })

  it('has one error message, under its own id', () => {
    const html = build({ ...range, subtitle: 'Both days count' })
    expect(html).to.include("fieldErrorMessage('r'")
    expect(html).to.include(":described-by=\"(v$.data.r ? v$.data.r.$error : false) ? 'cardscript-input-r-hint cardscript-input-r-error' : 'cardscript-input-r-hint'\"")
    expect(html).to.include('@blur="v$.data.r && (data.from || data.to) && v$.data.r.$touch()"')
  })
})
