/* eslint-env mocha */

'use strict'
const cardscriptToQuasar = require('./../lib/')
const builders = require('./../lib/builders')
const { templateString, titleExpression } = require('./../lib/utils/title-expression')
const chai = require('chai')
const expect = chai.expect

const build = definition => builders[definition.type].conversionFunction(definition, {}, 0)
// The host app's validation message tests use the same lists: it says "Select an answer" for these
// questions, and the summary puts the question in front. Change both together.
const QUESTIONS = ['Is it occupied?', 'Does the person have a sensory impairment', 'Are you raising this on behalf of:', 'Any pets? (e.g. dogs)', 'Please select which command requires this referral?']
const NOT_QUESTIONS = ['Issue date', 'Please select the outcome', 'If other, please specify', 'State machine name', 'Island', 'Whole address']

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
    expect(html).to.include('{{ fieldErrorMessage(\'name\', { title: "Full name", ask: \'enter\' }) }}')
    expect(html).to.include(' outlined hide-bottom-space ')
    expect(html).to.include('for="cardscript-input-name"')
    expect(html).to.include(':aria-describedby="(v$.data.name ? v$.data.name.$error : false) ? \'cardscript-input-name-hint cardscript-input-name-error\' : \'cardscript-input-name-hint\'"')
  })

  it('no longer uses Quasar\'s error message under the input', function () {
    for (const type of ['Input.Text', 'Input.Number', 'Input.Date', 'Input.DateTime', 'Input.Time', 'Input.ChoiceSet']) {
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
    expect(build({ type: 'Input.Number', id: 'n', width: '10' })).to.include('input-width-10')
    expect(build({ type: 'Input.Text', id: 'a', width: 'full' })).to.not.include('input-width')
    expect(build({ type: 'Input.Text', id: 'a', width: 'huge' })).to.not.include('input-width')
  })

  it('labels radios and checkboxes as a group, not one input', function () {
    const html = build({ type: 'Input.ChoiceSet', id: 'c', title: 'Colour', style: 'expanded', isMultiSelect: true, choices: [] })
    expect(html).to.include('<span class="form-label" id="cardscript-input-c-label">Colour</span>')
    expect(html).to.not.include('<label class="form-label"')
    expect(html).to.not.include('@blur')
    expect(html.indexOf('Select all that apply.')).to.be.below(html.indexOf('form-error-message'))
  })

  it('makes radios and checkboxes a fieldset with the title as its legend (sc-34906)', function () {
    const radios = build({ type: 'Input.ChoiceSet', id: 'c', title: 'Colour', subtitle: 'Pick one', style: 'expanded', choices: [] })
    expect(radios).to.match(/^<fieldset id="CARDSCRIPT_c" class="form-group[^>]*><legend class="form-label-row"><span class="form-label" id="cardscript-input-c-label">Colour<\/span><\/legend>/)
    expect(radios).to.match(/<fieldset [^>]*:aria-describedby="[^"]* \? 'cardscript-input-c-hint cardscript-input-c-error' : 'cardscript-input-c-hint'"/)
    expect(radios).to.not.include('<q-field')

    const checkboxes = build({ type: 'Input.ChoiceSet', id: 'c', title: 'Colour', isMultiSelect: true, choices: [] })
    expect(checkboxes).to.include('<div id="cardscript-input-c-hint-2" class="form-hint">Select all that apply.</div>')
    expect(checkboxes).to.include(": 'cardscript-input-c-hint-2'\"")

    const dropdown = build({ type: 'Input.ChoiceSet', id: 'c', title: 'Colour', choices: [] })
    expect(dropdown).to.not.include('fieldset')
    expect(dropdown).to.not.include('legend')
  })

  it('keeps single-line text as an input, so Enter does not add new lines', function () {
    const html = build({ type: 'Input.Text', id: 'name', title: 'Name' })
    expect(html).to.not.include('autogrow')
    expect(html).to.not.include('type="textarea"')
    expect(html).to.not.include('input-multiline')
  })

  it('makes isMultiline a textarea that grows as you type', function () {
    const html = build({ type: 'Input.Text', id: 'notes', title: 'Notes', isMultiline: true, width: 20 })
    expect(html).to.include('type="textarea"')
    expect(html).to.include(' autogrow ')
    expect(html).to.include('class="input-multiline input-width-20"')
  })

  it('tells the error message what the user has to do', function () {
    expect(build({ type: 'Input.ChoiceSet', id: 'c', title: 'Message type', choices: [] })).to.include('{{ fieldErrorMessage(\'c\', { title: "Message type", ask: \'select\' }) }}')
    expect(build({ type: 'Input.Number', id: 'n', title: 'Age' })).to.include('ask: \'enter\'')
  })

  it('keeps titles safe inside the error message', function () {
    const html = build({ type: 'Input.Text', id: 'a', title: 'Odd <b>}} x {{</b> & "quotes"' })
    const message = html.match(/\{\{ fieldErrorMessage\((.*)\) \}\}/)[1]
    expect(message).to.not.match(/[<>&]|\{\{|\}\}/)
    expect(message).to.include('"Odd \\u007d\\u007d x \\u007b\\u007b \\u0026 \\"quotes\\""')
  })

  it('gives back the same text from templateString and titleExpression, whatever it holds', function () {
    const run = js => new Function('data', `return ${js}`)({ x: 'X' }) // eslint-disable-line no-new-func
    const hostile = [
      '{{ alert(1) }}', '}} {{', '</p><script>alert(1)</script>', '<img src=x onerror="alert(1)">',
      '"; alert(1); "', '\\"; alert(1); //', "' + alert(1) + '", '`${alert(1)}`', '&quot;&lt;', 'line\nbreak\u2028' // eslint-disable-line no-template-curly-in-string
    ]
    for (const text of hostile) {
      const js = templateString(text)
      expect(js, text).to.not.match(/[<>&{}]/)
      expect(run(js), text).to.equal(text)
      if (text.includes('{{')) continue // starts a template, so it's code, not text
      expect(run(titleExpression(`${text}{{ data.x }}${text}`)), text).to.equal(`${text}X${text}`)
    }
  })

  it('gives Date and DateTime a focusable, labelled control', function () {
    for (const type of ['Input.Date', 'Input.DateTime']) {
      const html = build({ type, id: 'd', title: 'Visit date' })
      expect(html).to.include('<span class="form-label" id="cardscript-input-d-label">Visit date</span>')
      expect(html).to.include('<template v-slot:control><div id="cardscript-input-d" class="self-center full-width no-outline" tabindex="0" role="textbox" aria-readonly="true" aria-labelledby="cardscript-input-d-label"')
      expect(html).to.not.include('for="cardscript-input-d"')
    }
  })

  it('names an untitled Date or DateTime with aria-label, not a missing label', function () {
    const date = build({ type: 'Input.Date', id: 'd' })
    expect(date).to.include('aria-label="Date"')
    expect(date).to.not.include('aria-labelledby')
    expect(build({ type: 'Input.DateTime', id: 'd' })).to.include('aria-label="Date and time"')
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
    expect(html).to.include('[{&quot;id&quot;:&quot;name&quot;,&quot;title&quot;:&quot;Name&quot;,&quot;ask&quot;:&quot;enter&quot;,&quot;prefix&quot;:&quot;&quot;},{&quot;id&quot;:&quot;age&quot;,&quot;title&quot;:&quot;How old are you?&quot;,&quot;ask&quot;:&quot;enter&quot;,&quot;prefix&quot;:&quot;How old are you? &quot;}]')
    expect(html).to.include('{{ f.prefix }}{{ fieldErrorMessage(f.id, f) }}')
    expect(html).to.include('@click.prevent="focusField(f.id)"')
  })

  it('lists inputs behind showWhen, but only shows them when they are in error', function () {
    const html = card([
      { type: 'Input.Text', id: 'a', title: 'A' },
      { type: 'Input.Text', id: 'b', title: 'B', showWhen: 'data.a === \'YES\'' }
    ])
    expect(html).to.include('{&quot;id&quot;:&quot;b&quot;,&quot;title&quot;:&quot;B&quot;,&quot;ask&quot;:&quot;enter&quot;,&quot;prefix&quot;:&quot;&quot;}')
    expect(html).to.include('<li v-if="({ &quot;b&quot;: !!((data.a === \'YES\')) })[f.id] !== false && v$.data[f.id] && v$.data[f.id].$error">')
  })

  it('only lists a field while it and its containers are shown', function () {
    const html = card([
      { type: 'Container', showWhen: 'data.x', items: [{ type: 'Input.Text', id: 'c', title: 'C', showWhen: 'data.y > 1' }] },
      { type: 'Input.Text', id: 'd', title: 'D' }
    ])
    expect(html).to.include('({ &quot;c&quot;: !!((data.x) &amp;&amp; (data.y > 1)) })[f.id] !== false && ')
    expect(html).to.not.include('&quot;d&quot;: !!')
  })

  it('has no shown check when no field is behind showWhen', function () {
    expect(card([{ type: 'Input.Text', id: 'a', title: 'A' }])).to.include('<li v-if="v$.data[f.id] && v$.data[f.id].$error">')
  })

  it('only shows after a failed submit', function () {
    expect(card([{ type: 'Input.Text', id: 'a' }])).to.include('v-if="invalidFields && Object.keys(invalidFields).length > 0 &&')
  })

  it('uses the first line of an HTML title, as plain text, for messages', function () {
    const title = '9(1&2) Has the person displayed fire safety instructions?<br /> This should include:<br><ul><li>The evacuation strategy,</li></ul>'
    const html = card([{ type: 'Input.ChoiceSet', id: 'q', title, choices: [{ title: 'Yes', value: 'YES' }] }])
    expect(html).to.include('&quot;title&quot;:&quot;9(1&amp;2) Has the person displayed fire safety instructions?&quot;')
    expect(html).to.include('&quot;prefix&quot;:&quot;9(1&amp;2) Has the person displayed fire safety instructions? &quot;')
    expect(html).to.include('fieldErrorMessage(\'q\', { title: "9(1\\u00262) Has the person displayed fire safety instructions?", ask: \'select\' })')
    expect(html).to.not.include('&lt;br')
  })

  it('keeps a plain < or > in a title', function () {
    const html = card([{ type: 'Input.Number', id: 'n', title: 'Is it < 5 and > 2?' }])
    expect(html).to.include('&quot;title&quot;:&quot;Is it &lt; 5 and > 2?&quot;')
  })

  it('puts a question first, with or without a question mark at the end', function () {
    const prefix = title => card([{ type: 'Input.Text', id: 'a', title }]).match(/&quot;prefix&quot;:&quot;(.*?)&quot;\}/)[1]
    for (const title of QUESTIONS) expect(prefix(title), title).to.equal(`${title} `)
    for (const title of NOT_QUESTIONS) expect(prefix(title), title).to.equal('')
  })

  describe('titles with templates', function () {
    // The list in the summary's v-for, run as Vue would, with the card's data
    const summaryList = (html, data) => {
      const list = html.match(/v-for="f in (\[.*?\])" :key="f.id"/)[1]
        .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&')
      return new Function('data', `return ${list}`)(data) // eslint-disable-line no-new-func
    }
    const title = "{{ data.type === 'OTHER' ? `Who is this ${data.kind} for?` : 'Organisation' }}" // eslint-disable-line no-template-curly-in-string

    it('fills them in, in the summary', function () {
      const html = card([{ type: 'Input.ChoiceSet', id: 'org', title, choices: [] }])
      const [other] = summaryList(html, { type: 'OTHER', kind: 'concern' })
      expect(other.title).to.equal('Who is this concern for?')
      expect(other.prefix).to.equal('Who is this concern for? ')
      expect(other.ask).to.equal('select')
      const [org] = summaryList(html, { type: 'PHONE' })
      expect(org.title).to.equal('Organisation')
      expect(org.prefix).to.equal('')
    })

    it('fills them in, in the message above the input', function () {
      expect(build({ type: 'Input.Text', id: 'a', title: 'Name of {{ data.who }}' }))
        .to.include("{{ fieldErrorMessage('a', { title: [\"Name of \",(data.who)].join(''), ask: 'enter' }) }}")
    })

    it('keeps < and && in a template, and shows nothing for a missing value', function () {
      const html = card([{ type: 'Input.Text', id: 'a', title: '<b>Room</b> {{ data.n <b.length && data.n > 0 ? "small" : data.none }}<br>More' }])
      expect(html).to.include('data.n &lt;b.length &amp;&amp; data.n > 0')
      const text = card([{ type: 'Input.Text', id: 'a', title: 'Room{{ data.none }}' }])
      expect(summaryList(text, {})[0].title).to.equal('Room')
    })

    it('does not run a title until its message shows', function () {
      const html = card([{ type: 'Input.Text', id: 'a', title: 'Name of {{ data.person.name }}', showWhen: 'data.person' }])
      expect(() => summaryList(html, {})).to.not.throw()
    })
  })

  it('is left out of cards with no inputs', function () {
    expect(card([{ type: 'TextBlock', text: 'Hello' }])).to.not.include('error-summary')
  })
})

describe('Input tag beside the label (sc-35359)', function () {
  const tag = { text: 'Missing risk factor', color: 'warning', icon: 'warning', showWhen: '!data.c' }

  it('puts the tag inside the label, after the text, styled as a Tag', function () {
    const html = build({ type: 'Input.ChoiceSet', id: 'c', title: 'Occupants', style: 'expanded', choices: [], tag })
    expect(html).to.include(`<span class="form-label" id="cardscript-input-c-label">Occupants ${builders.Tag.conversionFunction(tag, { flush: true })}</span>`)
    expect(html).to.include('<template v-if="!data.c"><span class="space-my-1 space-mx-0 status-tag bg-warn-container">')
    expect(html).to.include('<q-icon name="warning" aria-hidden="true"></q-icon>')

    const text = build({ type: 'Input.Text', id: 'a', title: 'Name', tag })
    expect(text).to.include(`<label class="form-label" for="cardscript-input-a">Name ${builders.Tag.conversionFunction(tag, { flush: true })}</label>`)
  })

  it('works on every input that uses the shared layout', function () {
    for (const type of ['Input.Text', 'Input.Number', 'Input.Date', 'Input.DateTime', 'Input.Time', 'Input.ChoiceSet']) {
      const html = build({ type, id: 'a', title: 'A', choices: [], tag })
      expect(html, type).to.include('Missing risk factor')
      expect(html.indexOf('form-label-row'), type).to.be.below(html.indexOf('Missing risk factor'))
    }
  })

  it('shows the label row for a tag on an input with no title', function () {
    expect(build({ type: 'Input.Text', id: 'a', tag: { text: 'New' } })).to.include('class="form-label-row"')
  })

  it('ignores spacing and type on a tag', function () {
    const html = build({ type: 'Input.Text', id: 'a', title: 'A', tag: { text: 'New', spacing: 'large', type: 'Something' } })
    expect(html).to.equal(build({ type: 'Input.Text', id: 'a', title: 'A', tag: { text: 'New' } }))
  })

  it('has no empty label row for a tag with no text', function () {
    expect(build({ type: 'Input.Text', id: 'a', tag: { color: 'warning' } })).to.not.include('form-label-row')
  })

  it('hides the tag with its input', function () {
    const html = build({ type: 'Input.ChoiceSet', id: 'c', title: 'Occupants', style: 'expanded', choices: [], showWhen: "data.fsec === 'SCHOOL'", tag })
    expect(html.startsWith('<template v-if="data.fsec === \'SCHOOL\'">')).to.equal(true)
    expect(html.endsWith('</template>')).to.equal(true)
    expect(html).to.include('Missing risk factor')
  })

  it('leaves a Tag on its own with space either side', function () {
    expect(build({ type: 'Tag', text: 'New' })).to.include('class="space-ma-1 status-tag')
    expect(build({ type: 'Tag', text: 'New', spacing: 'large' })).to.include('class="space-my-6 space-mx-1 status-tag')
  })

  it('leaves inputs without a tag as they were', function () {
    expect(build({ type: 'Input.Text', id: 'a', title: 'A' })).to.not.include('status-tag')
  })
})

describe('Input.Text style, autocomplete and character count (sc-34883)', function () {
  it('has no Input.Email, Input.TelephoneNumber or Input.Name builders', function () {
    for (const type of ['Input.Email', 'Input.TelephoneNumber', 'Input.Name']) expect(builders[type], type).to.equal(undefined)
  })

  it('sets the input type from style, so phones show the right keyboard', function () {
    const tel = build({ type: 'Input.Text', id: 'phone', title: 'Phone number', style: 'tel' })
    expect(tel).to.include('type="tel"')
    expect(tel).to.include('spellcheck="false"')
    expect(tel).to.not.include('min="0"')
    expect(tel).to.not.include('disable-input-number-arrows')

    expect(build({ type: 'Input.Text', id: 'email', title: 'Email', style: 'email' })).to.include('type="email"')

    const text = build({ type: 'Input.Text', id: 'a', title: 'A', style: 'text' })
    expect(text).to.not.include('type=')
    expect(text).to.not.include('spellcheck')
  })

  it('has no default icon or title for tel and email', function () {
    const html = build({ type: 'Input.Text', id: 'phone', style: 'tel' })
    expect(html).to.not.include('q-icon')
    expect(html).to.not.include('form-label')
  })

  it('ignores style on several lines or the editor', function () {
    expect(build({ type: 'Input.Text', id: 'a', style: 'email', isMultiline: true })).to.not.include('type="email"')
    expect(build({ type: 'Input.Text', id: 'a', style: 'email', editor: true })).to.not.include('type="email"')
  })

  it('lets the browser fill in the answer with autocomplete', function () {
    expect(build({ type: 'Input.Text', id: 'n', autocomplete: 'name' })).to.include('autocomplete="name"')
    expect(build({ type: 'Input.Text', id: 'm', style: 'tel', autocomplete: 'mobile tel' })).to.include('autocomplete="mobile tel"')
    expect(build({ type: 'Input.Text', id: 'n', autocomplete: 'x" onfocus="alert(1)' })).to.not.include('autocomplete')
    expect(build({ type: 'Input.Text', id: 'n', autocomplete: 'name', editor: true })).to.not.include('autocomplete')
  })

  it('shows a character count under the input when maxLength is set', function () {
    const html = build({ type: 'Input.Text', id: 'notes', title: 'Notes', maxLength: 200 })
    expect(html.indexOf('<q-input')).to.be.below(html.indexOf('form-character-count'))
    expect(html).to.include('<div id="cardscript-input-notes-count-hint" class="visually-hidden">You can enter up to 200 characters</div>')
    expect(html).to.include('class="form-character-count" :class="{ \'form-character-count--error\': 0 > (200 - String(data.notes == null ? \'\' : data.notes).length) }" aria-hidden="true"')
    expect(html).to.include('class="visually-hidden" aria-live="polite">{{ 50 >= (200 - ')
    expect(html).to.include(':aria-describedby="(v$.data.notes ? v$.data.notes.$error : false) ? \'cardscript-input-notes-count-hint cardscript-input-notes-error\' : \'cardscript-input-notes-count-hint\'"')
  })

  it('reads the hint before the character count limit', function () {
    const html = build({ type: 'Input.Text', id: 'n', title: 'N', subtitle: 'Hint', maxLength: 10 })
    expect(html).to.include(': \'cardscript-input-n-hint cardscript-input-n-count-hint\'"')
  })

  it('says how many characters are left, or how many too many', function () {
    const html = build({ type: 'Input.Text', id: 'n', maxLength: 10 })
    const expression = html.match(/aria-hidden="true">\{\{ (.*?) \}\}<\/div>/)[1]
    const message = value => new Function('data', `return ${expression}`)({ n: value }) // eslint-disable-line no-new-func
    expect(message(null)).to.equal('You have 10 characters remaining')
    expect(message('123456789')).to.equal('You have 1 character remaining')
    expect(message('12345678901')).to.equal('You have 1 character too many')
    expect(message('123456789012')).to.equal('You have 2 characters too many')
  })

  it('has no character count without maxLength, or on the editor', function () {
    expect(build({ type: 'Input.Text', id: 'n' })).to.not.include('form-character-count')
    expect(build({ type: 'Input.Text', id: 'n', maxLength: 10, editor: true })).to.not.include('form-character-count')
    expect(build({ type: 'Input.Text', id: 'n', maxLength: 'lots' })).to.not.include('form-character-count')
  })
})
