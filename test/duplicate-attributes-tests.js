/* eslint-env mocha */

const expect = require('chai').expect
const cardscriptToQuasar = require('./../lib')
const ComponentBuilder = require('./../lib/utils/Component-builder')
const examples = require('@wmfs/cardscript-examples')

const card = body => ({ type: 'AdaptiveCard', body })

// Attribute names used more than once on any tag. Vue won't compile a template with one,
// and the whole card renders blank (sc-35119).
function duplicateAttributes (template) {
  const found = []
  for (const [tag] of template.matchAll(/<[a-zA-Z](?:[^<>"]|"[^"]*")*>/g)) { // a value can contain > (e.g. =>)
    const bare = tag.replace(/="[^"]*"/g, '=""') // values can contain spaces and colons
    const names = [...bare.matchAll(/\s([:@#a-zA-Z][\w:.@#-]*)(?==|\s|\/?>)/g)].map(m => m[1])
    const seen = new Set()
    for (const n of names) {
      if (seen.has(n)) found.push(`${n} in ${tag.slice(0, 80)}`)
      seen.add(n)
    }
  }
  return found
}

describe('Duplicate attributes (sc-35119)', () => {
  it('Jumbotron with a white-washed background image is light, with one :dark', () => {
    const { template } = cardscriptToQuasar(card([{ type: 'Jumbotron', title: 'T', backgroundImage: 'a.png', wash: 'white' }]))
    expect(template.match(/:dark=/g)).to.have.length(1)
    expect(template).to.contain(':dark="false"')
  })

  it('Jumbotron is dark otherwise', () => {
    for (const def of [{ wash: 'black', backgroundImage: 'a.png' }, {}]) {
      const { template } = cardscriptToQuasar(card([{ type: 'Jumbotron', title: 'T', ...def }]))
      expect(template.match(/:dark=/g)).to.have.length(1)
      expect(template).to.contain(':dark="true"')
    }
  })

  it('vertical MarkupTable with wrapCells has one wrap-cells', () => {
    const { template } = cardscriptToQuasar(card([{ type: 'MarkupTable', id: 't', orientation: 'vertical', wrapCells: true, arrayPath: 'data.rows', columns: [{ title: 'A', value: '{{ item.a }}' }] }]))
    expect(duplicateAttributes(template)).to.eql([])
    expect(template).to.contain('wrap-cells')
  })

  it('addAttribute combines class and style, and replaces anything else', () => {
    const b = new ComponentBuilder()
    const tag = b.addTag('div')
      .addAttribute('class', 'a').addAttribute('class', 'b')
      .addAttribute('style', 'color: red;').addAttribute('style', 'margin: 0')
      .addAttribute(':dark', true).addAttribute(':dark', false)
      .addAttribute('dense', null).addAttribute('dense', null)
    expect(tag.attributes).to.eql(['class="a b"', 'style="color: red; margin: 0"', ':dark="false"', 'dense'])
  })

  it('no example card renders a tag with a duplicate attribute', () => {
    for (const [name, example] of Object.entries(examples)) {
      if (!example || example.type !== 'AdaptiveCard') continue
      const { template } = cardscriptToQuasar(JSON.parse(JSON.stringify(example)))
      expect(duplicateAttributes(template), name).to.eql([])
    }
  })
})
