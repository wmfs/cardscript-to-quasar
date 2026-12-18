/* eslint-env mocha */

const expect = require('chai').expect
const cardscriptToQuasar = require('./../lib')

const KEY = Symbol.for('wmfs.cardscript.plugins')

// What registerPlugin from @wmfs/cardscript-schema does, without depending on it
function register (type, builder, extra = {}) {
  globalThis[KEY] = globalThis[KEY] || { elements: new Map(), version: 0 }
  globalThis[KEY].elements.set(type, { type, plugin: 'test', schema: {}, builder, ...extra })
  globalThis[KEY].version++
}

describe('Plugin elements', () => {
  afterEach(() => globalThis[KEY].elements.delete('Test.Widget'))

  it('builds a plugin element with the plugin builder and shared helpers', () => {
    register('Test.Widget', (definition, options, { ComponentBuilder, applyElementLayout, applyComponentId }) => {
      const builder = new ComponentBuilder(definition)
      const div = builder.addTag('test-widget')
      div.addAttribute(':model', div.getDataPath())
      applyComponentId(div, definition.id)
      applyElementLayout(definition, div)
      return builder.compile()
    })
    const { template } = cardscriptToQuasar({
      type: 'AdaptiveCard',
      body: [{ type: 'Test.Widget', id: 'w', spacing: 'small', showWhen: 'data.on' }]
    })
    expect(template).to.contain('<template v-if="data.on"><test-widget :model="data" id="CARDSCRIPT_w" class="space-py-1"></test-widget></template>')
  })

  it('lists the inputs a plugin element validates in the error summary', () => {
    register('Test.Widget', definition => `<test-widget id="${definition.id}"></test-widget>`, {
      summaryFields: element => [{ id: element.id, title: 'Find it' }, { id: 'line1', title: 'Line 1', ask: 'enter' }, { title: 'No id' }]
    })
    const { template } = cardscriptToQuasar({ type: 'AdaptiveCard', body: [{ type: 'Test.Widget', id: 'w' }] })
    expect(template).to.contain('[{&quot;id&quot;:&quot;w&quot;,&quot;title&quot;:&quot;Find it&quot;,&quot;ask&quot;:&quot;enter&quot;,&quot;prefix&quot;:&quot;&quot;},{&quot;id&quot;:&quot;line1&quot;,&quot;title&quot;:&quot;Line 1&quot;,&quot;ask&quot;:&quot;enter&quot;,&quot;prefix&quot;:&quot;&quot;}]')
  })

  it('lists a plugin element by its id and title when its summaryFields throws', () => {
    register('Input.Widget', definition => `<test-widget id="${definition.id}"></test-widget>`, {
      summaryFields: () => { throw new Error('boom') }
    })
    const warn = console.warn
    console.warn = () => {}
    const { template } = cardscriptToQuasar({ type: 'AdaptiveCard', body: [{ type: 'Input.Widget', id: 'w', title: 'Widget' }] })
    console.warn = warn
    globalThis[KEY].elements.delete('Input.Widget')
    expect(template).to.contain('[{&quot;id&quot;:&quot;w&quot;,&quot;title&quot;:&quot;Widget&quot;,&quot;ask&quot;:&quot;enter&quot;,&quot;prefix&quot;:&quot;&quot;}]')
  })

  it('lists a plugin element by its id and title when the plugin does not say', () => {
    register('Input.Widget', definition => `<test-widget id="${definition.id}"></test-widget>`)
    const { template } = cardscriptToQuasar({ type: 'AdaptiveCard', body: [{ type: 'Input.Widget', id: 'w', title: 'Widget' }] })
    globalThis[KEY].elements.delete('Input.Widget')
    expect(template).to.contain('[{&quot;id&quot;:&quot;w&quot;,&quot;title&quot;:&quot;Widget&quot;,&quot;ask&quot;:&quot;enter&quot;,&quot;prefix&quot;:&quot;&quot;}]')
  })

  it('ignores types nobody registered', () => {
    const { template } = cardscriptToQuasar({ type: 'AdaptiveCard', body: [{ type: 'Test.Widget' }] })
    expect(template).to.not.contain('test-widget')
  })
})
