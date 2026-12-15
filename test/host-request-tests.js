/* eslint-env mocha */

const expect = require('chai').expect
const cardscriptToQuasar = require('./../lib')

const build = (...body) => cardscriptToQuasar({ type: 'AdaptiveCard', body }).template

describe('Host requests', () => {
  it('push and replace card actions ask the host to launch', () => {
    const template = build({
      type: 'ActionSet',
      actions: [
        { type: 'Action.PushCard', title: 'Open', stateMachineName: 'a_1_0' },
        { type: 'Action.ReplaceCard', title: 'Swap', stateMachineName: 'test_swap_1_0' }
      ]
    })
    expect(template).to.contain("host({ type: 'launch', from: 'Action.PushCard', mode: 'push', launch: { stateMachineName: 'a_1_0', input: undefined, title: 'Open' } })")
    expect(template).to.contain("host({ type: 'launch', from: 'Action.ReplaceCard', mode: 'replace', launch:")
  })

  it('nested input is passed in full', () => {
    const template = build({ type: 'ActionSet', actions: [{ type: 'Action.PushCard', title: 'Open', stateMachineName: 'a_1_0', input: { a: { b: { c: 1 } } } }] })
    expect(template).to.contain('c: 1')
    expect(template).to.not.contain('[Object]')
  })

  it('an API lookup action asks the host to fetch', () => {
    const template = build({ type: 'ActionSet', actions: [{ type: 'Action.ApiLookup', title: 'Look up', stateMachineName: 'test_lookup_1_0', input: {} }] })
    expect(template).to.contain("host({ type: 'fetch', from: 'Action.ApiLookup', endpoint: { stateMachineName: 'test_lookup_1_0', input: {} } })")
  })

  it('launches from data are passed to the host as they are', () => {
    const template = build({ type: 'ActionSet', launchesPath: 'data.launches' })
    expect(template).to.contain("host({ type: 'launch', from: 'launchesPath', mode: 'push', launch: launch })")
  })

  it('clickToLaunch and showLaunches ask the host to launch', () => {
    const template = build({ type: 'List', arrayPath: 'data.items', clickToLaunch: true, showLaunches: true, templates: { label: '{{item.name}}' } })
    expect(template).to.contain("host({ type: 'launch', from: 'clickToLaunch', mode: 'push', launch: Array.isArray(item.launches) && item.launches.length ? item.launches[0] : null })")
    expect(template).to.contain("host({ type: 'launch', from: 'showLaunches', launch: launch })")
  })

  it('a choice with an endpoint updates the card, then asks the host to fetch', () => {
    const template = build({ type: 'Input.ChoiceSet', id: 'station', choices: [], onSelectionEndpoint: { name: 'test_stations_1_0', params: { a: '{{data.station}}' } } })
    expect(template).to.contain("val => (action('ChoiceSelection', { val, choicesPath: '', dataPath: 'data.station', resetDataPaths: null }), host({ type: 'fetch', from: 'Input.ChoiceSet', endpoint: { name: 'test_stations_1_0', params: { a: '{{data.station}}' } } }))")
  })

  it('a choice without an endpoint does not call the host', () => {
    const template = build({ type: 'Input.ChoiceSet', id: 'station', choices: [] })
    expect(template).to.not.contain('host(')
  })

  it('pagination asks the host to fetch', () => {
    const template = build({ type: 'Pagination', page: 'data.page', totalPages: 'data.totalPages', endpoint: { stateMachineName: 'test_page_1_0', input: {} } })
    expect(template).to.contain("host({ type: 'fetch', from: 'Pagination', endpoint: { stateMachineName: 'test_page_1_0', input: {} } })")
  })

  it('a file upload gets its form fields from the host', () => {
    const template = build({ type: 'Input.FileUpload', id: 'doc', onUploadEndpoint: { name: 'test_upload_1_0' }, additionalFields: { uprn: '${data.uprn}' } }) // eslint-disable-line no-template-curly-in-string
    expect(template).to.contain(":form-fields=\"host({ type: 'upload', from: 'Input.FileUpload', id: 'doc', endpoint: { name: 'test_upload_1_0' }, fields: [{name:'uprn',value:`${data.uprn}`}] })\"") // eslint-disable-line no-template-curly-in-string
  })

  it('a date with an endpoint updates the card, then asks the host to fetch', () => {
    const template = build({ type: 'Input.Date', id: 'd', onSelectionEndpoint: { name: 'test_date_1_0' } })
    expect(template).to.contain("val => (action('DateTimeEntry', { val, dataPath: 'data.d', resetDataPaths: null }), host({ type: 'fetch', from: 'Input.Date', endpoint: { name: 'test_date_1_0' } }))")
  })

  it('a date and time with an endpoint updates the card, then asks the host to fetch', () => {
    const template = build({ type: 'Input.DateTime', id: 'dt', onSelectionEndpoint: { name: 'test_date_1_0' } })
    expect(template).to.contain("val => (action('DateTimeEntry', { val, dataPath: 'data.dt', resetDataPaths: null }), host({ type: 'fetch', from: 'Input.DateTime', endpoint: { name: 'test_date_1_0' } }))")
  })

  it('dates without an endpoint do not call the host', () => {
    const template = build({ type: 'Input.Date', id: 'd' }, { type: 'Input.DateTime', id: 'dt' })
    expect(template).to.contain("action('DateTimeEntry'")
    expect(template).to.not.contain('host(')
  })

  it('a list selection with an endpoint updates the card, then asks the host to fetch', () => {
    const template = build({ type: 'List', id: 'l', arrayPath: 'data.items', selectionType: 'multi', onSelectionEndpoint: { name: 'test_list_1_0' }, templates: { label: '{{item.name}}' } })
    expect(template).to.contain("action('ListSelection', { idx, sourcePath: 'data.items', destPath: 'data.l', selectionMax: 0, selectionType: 'multi', rowKey: 'undefined' }), host({ type: 'fetch', from: 'List', endpoint: { name: 'test_list_1_0' } })")
  })

  it('a list selection without an endpoint does not call the host', () => {
    const template = build({ type: 'List', id: 'l', arrayPath: 'data.items', selectionType: 'single', templates: { label: '{{item.name}}' } })
    expect(template).to.contain("action('ListSelection'")
    expect(template).to.not.contain('host(')
  })

  it('a markup table row with clickToLaunch asks the host to launch', () => {
    const template = build({ type: 'MarkupTable', id: 't', arrayPath: 'data.rows', clickToLaunch: true, columns: [{ title: 'A', value: '{{item.a}}' }] })
    expect(template).to.contain("host({ type: 'launch', from: 'clickToLaunch', mode: 'push', launch: item.launches[0] })")
  })

  it('a timeline entry with clickToLaunch asks the host to launch', () => {
    const template = build({ type: 'Timeline', arrayPath: 'data.events', items: [{ type: 'TimelineEntry', title: '{{item.title}}', clickToLaunch: true }] })
    expect(template).to.contain("host({ type: 'launch', from: 'clickToLaunch', mode: 'push', launch: Array.isArray(item.launches) && item.launches.length ? item.launches[0] : null })")
  })

  it('an API lookup asks the host to fetch, and for the next page', () => {
    const template = build({
      type: 'Input.ApiLookup',
      id: 'look',
      endpoint: { name: 'test_lookup_1_0' },
      ctxPaths: { results: 'results', totalHits: 'totalHits' },
      showPagination: true,
      parametersCard: { body: [] },
      resultsCard: { body: [] }
    })
    expect(template).to.contain("host({ type: 'fetch', from: 'Input.ApiLookup', id: 'look', endpoint: { name: 'test_lookup_1_0' }, ctxPaths: { results: 'results', totalHits: 'totalHits' } })")
    expect(template).to.contain("host({ type: 'fetch', from: 'Input.ApiLookup', next: true, id: 'look', endpoint: { name: 'test_lookup_1_0' }, ctxPaths: { results: 'results', totalHits: 'totalHits' } })")
  })

  it('no template calls the host app directly', () => {
    const template = build(
      { type: 'Table', arrayPath: 'data.rows', clickToLaunch: true, columns: [{ title: 'A', field: 'a' }] },
      { type: 'Tree', id: 'tree', clickToLaunch: true }
    )
    expect(template).to.contain("host({ type: 'launch', from: 'clickToLaunch', mode: 'push', launch: props.row.launches[0] })")
    expect(template).to.contain("host({ type: 'launch', from: 'clickToLaunch', mode: 'push', launch: prop.node.launches[0] })")
    expect(template).to.not.match(/start\(/)
  })
})
