/* eslint-env mocha */

const expect = require('chai').expect
const cardscriptToQuasar = require('./../lib')

const KEY = Symbol.for('wmfs.cardscript.plugins')

// What registerPlugin from @wmfs/cardscript-schema does, without depending on it
function register (type, builder) {
  globalThis[KEY] = globalThis[KEY] || { elements: new Map(), version: 0 }
  globalThis[KEY].elements.set(type, { type, plugin: 'test', schema: {}, builder })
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

  it('ignores types nobody registered', () => {
    const { template } = cardscriptToQuasar({ type: 'AdaptiveCard', body: [{ type: 'Test.Widget' }] })
    expect(template).to.not.contain('test-widget')
  })
})
