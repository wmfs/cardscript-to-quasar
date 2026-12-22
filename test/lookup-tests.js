/* eslint-env mocha */

const expect = require('chai').expect
const cardscriptToQuasar = require('./../lib')
const { clearDataPaths, searchFieldIds, initialState } = require('./../lib/utils/lookups')

// Whitespace squashed: long values are wrapped over lines
const build = (...body) => cardscriptToQuasar({ type: 'AdaptiveCard', body }).template.replace(/\s+/g, ' ')

const lookup = {
  type: 'Action.Execute',
  id: 'people',
  title: 'Search',
  stateMachineName: 'test_searchPeople_1_0',
  input: { name: '$.name', status: '$.status', fixed: 'x' },
  ctxPaths: { results: 'rows', totalHits: 'count' },
  resultsPerPage: 10
}

describe('Lookups: Action.Execute with an id and ctxPaths (sc-35263)', () => {
  it('asks the host to run the lookup, with everything it needs', () => {
    const template = build(lookup)
    expect(template).to.contain("host({ type: 'fetch', from: 'Action.Execute', lookup: { id: 'people', stateMachineName: 'test_searchPeople_1_0', input: { name: '$.name', status: '$.status', fixed: 'x' }, ctxPaths: { results: 'rows', totalHits: 'count' }, resultsPerPage: 10 } })")
  })

  it('passes sendLocation and validateInputs when given', () => {
    const template = build({ ...lookup, sendLocation: true, validateInputs: ['name'] })
    expect(template).to.contain('sendLocation: true')
    expect(template).to.contain("validateInputs: [ 'name' ]")
  })

  it('shows a spinner on the button and disables it while running', () => {
    const template = build({ ...lookup, disableWhen: '!data.name' })
    expect(template).to.contain(':loading="data.people.loading"')
    expect(template).to.contain(':disable="data.people.loading || (!data.name)"')
  })

  it('without ctxPaths it merges the result, with no lookup state', () => {
    const template = build({ type: 'Action.Execute', id: 'x', title: 'Go', stateMachineName: 'a_1_0', input: {} })
    expect(template).to.contain("from: 'Action.Execute', endpoint:")
    expect(template).to.not.contain('data.x.loading')
  })

  it('showClear adds a Clear button that resets the search fields to their defaults and clears the results', () => {
    const template = build(
      { type: 'Input.Text', id: 'name' },
      { type: 'Input.ChoiceSet', id: 'status', value: 'OPEN', choices: [] },
      { ...lookup, showClear: true }
    )
    expect(template).to.contain('label="Clear"')
    expect(template).to.contain("action('ResetDataPaths', { dataPaths: [ [ 'data.name', null ], [ 'data.status', 'OPEN' ], [ 'data.people',")
  })
})

describe('Lookup helpers', () => {
  it('search fields are the inputs read with $.', () => {
    expect(searchFieldIds(lookup)).to.eql(['name', 'status'])
  })

  it('a GDS date field also resets its day, month and year', () => {
    const pairs = clearDataPaths({ id: 'l', input: { d: '$.d' } }, { d: { type: 'Input.Date', theme: 'GDS' } })
    expect(pairs[1]).to.eql(['data.d_$DATE', { date: null, month: null, year: null }])
  })

  it('a lookup starts on page 1 with no results', () => {
    expect(initialState(lookup)).to.eql({
      results: [],
      summary: { totalHits: 0 },
      pagination: { page: 1, offset: 0, limit: 10, totalPages: 0 },
      loading: false,
      searched: false
    })
  })
})

describe('Pagination with lookup', () => {
  it('pages through the lookup, disabled while it runs', () => {
    const template = build(lookup, { type: 'Pagination', lookup: 'people' })
    expect(template).to.contain('v-model="data.people.pagination.page"')
    expect(template).to.contain(':max="data.people.pagination.totalPages"')
    expect(template).to.contain(':disable="data.people.loading"')
    expect(template).to.contain("host({ type: 'fetch', from: 'Pagination', lookup: { id: 'people'")
  })

  it('a lookup that is not in the card is an error', () => {
    expect(() => build({ type: 'Pagination', lookup: 'missing' })).to.throw(/missing/)
  })

  it('without lookup it calls its endpoint, as before', () => {
    const template = build({ type: 'Pagination', page: 'data.page', totalPages: 'data.totalPages', endpoint: { stateMachineName: 'a_1_0', input: {} } })
    expect(template).to.contain("host({ type: 'fetch', from: 'Pagination', endpoint: { stateMachineName: 'a_1_0', input: {} } })")
    expect(template).to.not.contain(':disable')
  })
})

describe('List and Table with lookup', () => {
  it('a List reads the results, with a count and a focusable block for the host to jump to', () => {
    const template = build(lookup, { type: 'List', lookup: 'people', templates: { label: '{{ item.name }}' } })
    expect(template).to.contain('id="lookupResultspeople" tabindex="-1"')
    expect(template).to.contain('role="status"')
    expect(template).to.contain('v-for="(item, idx) in data.people.results"')
    expect(template).to.contain("(data.people.summary.totalHits || (data.people.results || []).length) === 0 ? 'No results'")
    expect(template).to.contain("' results'")
  })

  it('notFoundText replaces "No results"', () => {
    const template = build(lookup, { type: 'List', lookup: 'people', notFoundText: "Nobody's here", templates: { label: 'x' } })
    expect(template).to.contain("'Nobody\\'s here'")
  })

  it('a Table reads the results and leaves paging to Pagination', () => {
    const template = build(lookup, { type: 'Table', lookup: 'people', columns: [{ title: 'Name', field: 'name' }] })
    expect(template).to.contain(':rows="data.people.results"')
    expect(template).to.contain('id="lookupResultspeople"')
    expect(template).to.contain('hide-bottom')
  })
})

describe('Lookup results count', () => {
  const template = cardscriptToQuasar({ type: 'AdaptiveCard', body: [{ ...lookup, resultsPerPage: 2 }, { type: 'List', lookup: 'people', templates: { label: 'x' } }] }).template
  const count = new Function('data', 'return ' + template.match(/<template v-if="[^"]*">\{\{ (.*?) \}\}<\/template>/s)[1]) // eslint-disable-line no-new-func
  const state = (results, totalHits, offset = 0) => ({ people: { results, summary: { totalHits }, pagination: { offset } } })

  it('says no results, one result, a page of results, or results with no total', () => {
    expect(count(state([], 0))).to.equal('No results')
    expect(count(state([1], 1))).to.equal('1 result')
    expect(count(state([1, 2], 5, 2))).to.equal('Showing 3 to 4 of 5 results')
    expect(count(state([1, 2, 3], 0))).to.equal('3 results')
  })
})

describe('Lookup in a list-style ActionSet', () => {
  it('is still a button, with its spinner', () => {
    const template = build({ type: 'ActionSet', actionStyle: 'list', actions: [lookup] })
    expect(template).to.contain('<q-btn label="Search"')
    expect(template).to.contain(':loading="data.people.loading"')
  })
})

describe('ActionSet horizontalAlignment', () => {
  it('puts buttons on the right or in the centre', () => {
    expect(build({ type: 'ActionSet', actionStyle: 'buttons', horizontalAlignment: 'right', actions: [] })).to.contain('class="row justify-end')
    expect(build({ type: 'ActionSet', actionStyle: 'buttons', horizontalAlignment: 'center', actions: [] })).to.contain('class="row justify-center')
    expect(build({ type: 'ActionSet', actionStyle: 'buttons', actions: [] })).to.not.contain('justify-')
  })
})

describe('Action.Execute without ctxPaths', () => {
  it('passes validateInputs to the host, to check only those fields', () => {
    const template = build({ type: 'Action.Execute', title: 'Check', stateMachineName: 'a_1_0', input: { email: '$.email' }, validateInputs: ['email'] })
    expect(template).to.contain("from: 'Action.Execute', endpoint: { stateMachineName: 'a_1_0', input: { email: '$.email' } }, key: 'execute1', validateInputs: [ 'email' ]")
  })
})

describe('Action.Execute without ctxPaths: spinner on the button', () => {
  it('has a key, and its spinner and disabled state read internals.executing', () => {
    const template = build(
      { type: 'Action.Execute', title: 'Add one', stateMachineName: 'a_1_0', input: {} },
      { type: 'Action.Execute', id: 'refresh', title: 'Refresh', stateMachineName: 'b_1_0', input: {}, disableWhen: '!data.x' }
    )
    expect(template).to.contain("key: 'execute1'")
    expect(template).to.contain(":loading=\"!!(internals.executing && internals.executing['execute1'])\"")
    expect(template).to.contain("key: 'refresh'")
    expect(template).to.contain(":disable=\"!!(internals.executing && internals.executing['refresh']) || (!data.x)\"")
  })

  it('numbers keys from 1 in every card', () => {
    build({ type: 'Action.Execute', title: 'A', stateMachineName: 'a_1_0' })
    expect(build({ type: 'Action.Execute', title: 'A', stateMachineName: 'a_1_0' })).to.contain("key: 'execute1'")
  })
})

describe('Lookup review fixes', () => {
  it('Pagination needs resultsPerPage on its lookup', () => {
    const { resultsPerPage, ...unpaged } = lookup
    expect(() => build(unpaged, { type: 'Pagination', lookup: 'people' })).to.throw(/resultsPerPage/)
  })

  it('a List or Table lookup must be a lookup in the card', () => {
    expect(() => build({ type: 'List', lookup: 'nope', templates: { label: 'x' } })).to.throw(/nope/)
    expect(() => build({ type: 'Table', lookup: 'nope', columns: [] })).to.throw(/nope/)
  })

  it('unnamed Execute buttons get their own keys', () => {
    const template = build(
      { type: 'ActionSet', actionStyle: 'buttons', actions: [{ type: 'Action.Execute', title: 'A', stateMachineName: 'a_1_0' }, { type: 'Action.Execute', title: 'B', stateMachineName: 'b_1_0' }] },
      { type: 'Action.Execute', title: 'C', stateMachineName: 'c_1_0' }
    )
    expect(template).to.contain("key: 'execute1'")
    expect(template).to.contain("key: 'execute2'")
    expect(template).to.contain("key: 'execute3'")
  })

  it('Clear puts toggles, multi-selects and editors back as the card starts them', () => {
    const pairs = clearDataPaths({ id: 'l', input: { t: '$.t', m: '$.m', e: '$.e', d: '$.d' } }, {
      t: { type: 'Input.Toggle' },
      m: { type: 'Input.ChoiceSet', isMultiSelect: true, value: 'A,B' },
      e: { type: 'Input.Text', editor: true },
      d: { type: 'Input.Date', value: '$TODAY' }
    })
    expect(pairs.slice(0, 4)).to.eql([['data.t', false], ['data.m', ['A', 'B']], ['data.e', ''], ['data.d', null]])
  })
})
