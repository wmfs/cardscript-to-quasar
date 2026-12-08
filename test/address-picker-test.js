/* eslint-env mocha */

const expect = require('chai').expect
const cardscriptToQuasar = require('./../lib')
const addressPickerConfig = require('./../lib/utils/address-picker-config')

describe('Input.Address (address picker)', () => {
  it('renders the address picker component with its settings', () => {
    const { template } = cardscriptToQuasar({
      type: 'AdaptiveCard',
      body: [{ type: 'Input.Address', id: 'selectedUprn', title: 'Where is the property?' }]
    })

    expect(template).to.contain('id="CARDSCRIPT_selectedUprn"')
    expect(template).to.contain('<tymly-address-picker')
    expect(template).to.contain(':model="data"')
    expect(template).to.contain('@update="patch => Object.assign(data, patch)"')
    expect(template).to.contain('&quot;title&quot;:&quot;Where is the property?&quot;')
    expect(template).to.not.contain('"title"')
  })

  it('wraps the picker in showWhen', () => {
    const { template } = cardscriptToQuasar({
      type: 'AdaptiveCard',
      body: [{ type: 'Input.Address', id: 'uprn', showWhen: 'data.isReady === true' }]
    })
    expect(template).to.contain('<template v-if="data.isReady === true">')
  })
})

describe('addressPickerConfig', () => {
  it('has sensible defaults', () => {
    const config = addressPickerConfig({ id: 'selectedUprn' })
    expect(config.keys).to.eql({
      uprn: 'selectedUprn',
      addressLabel: 'addressLabel',
      selectedAddress: 'selectedAddress',
      cannotFindAddress: 'cannotFindAddress',
      latitude: 'latitude',
      longitude: 'longitude'
    })
    expect(config.manualEntryFields.map(f => f.id)).to.eql(['addressLine1', 'addressLine2', 'townOrCity', 'county', 'postcode'])
    expect(config.searchEndpoint).to.eql('wmfs_addressPickerSearch_1_0')
    expect(config.validation.required).to.eql(true)
    expect(config.showMap).to.eql(true)
    expect(config.markerClick).to.eql('confirm')
    expect(config.markerActionLabel).to.eql('Choose this address')
    expect(config.markerShape).to.eql('pin')
    expect(config.markerColor).to.eql('#1d70b8')
    expect(config.selectedMarkerColor).to.eql('#d4351c')
    expect(config.showSelectedMarkerLabel).to.eql(true)
    expect(config.markerOutlineColor).to.eql('#ffffff')
    expect(config.currentLocationMarkerColor).to.eql('#1d70b8')
    expect(config.popupActionColor).to.eql('#00703c')
    expect(config.popupActionTextColor).to.eql('#ffffff')
    expect(config.popupSecondaryTextColor).to.eql('#505a5f')
  })

  it('wording, map settings, default centre and still map', () => {
    const config = addressPickerConfig({
      id: 'selectedUprn',
      text: { cantFind: 'Address not listed?', bad: 3 },
      map: { zoom: 14, height: '400px', scale: true, fullscreen: true, geolocate: true, hidePoi: true, unknown: true },
      defaultCentre: { latitude: 51.5, longitude: -0.12 },
      staticMapStyle: 'mapbox/light-v11',
      staticMapZoom: 18
    })
    expect(config.text).to.eql({ cantFind: 'Address not listed?' })
    expect(config.map).to.eql({ zoom: 14, height: '400px', scale: true, fullscreen: true, geolocate: true, hidePoi: true })
    expect(config.defaultCentre).to.eql({ latitude: 51.5, longitude: -0.12 })
    expect(config.staticMapStyle).to.eql('mapbox/light-v11')
    expect(config.staticMapZoom).to.eql(18)
    const defaults = addressPickerConfig({ id: 'selectedUprn', staticMapStyle: 'https://evil', defaultCentre: { latitude: 'x' } })
    expect(defaults.staticMapStyle).to.eql('mapbox/streets-v11')
    expect(defaults.defaultCentre).to.eql({ latitude: 52.4862, longitude: -1.8904 })
    expect(defaults.text).to.eql({})
  })

  it('can be customised', () => {
    const config = addressPickerConfig({
      id: 'home_uprn',
      idPrefix: 'home',
      manualEntryFields: ['buildingName', { key: 'addressLine1', title: 'Street' }, 'postcode'],
      showMap: false,
      markerClick: 'select',
      markerShape: 'dot',
      markerColor: '#0B0C0C',
      selectedMarkerColor: 'red; background: url(x)',
      showSelectedMarkerLabel: false,
      popupActionColor: '#1d70b8',
      allowGeoLocation: false,
      resultsPerPage: 100,
      validation: { requiredIf: 'data.hasHome === true', message: 'Choose the home address' }
    })
    expect(config.keys.cannotFindAddress).to.eql('home_cannotFindAddress')
    expect(config.manualEntryFields.map(f => [f.id, f.title, f.required])).to.eql([
      ['home_buildingName', 'Building name or description', false],
      ['home_addressLine1', 'Street', true],
      ['home_postcode', 'Postcode', true]
    ])
    expect(config.resultsPerPage).to.eql(50)
    expect(config.markerClick).to.eql('select')
    expect(config.markerShape).to.eql('dot')
    expect(config.markerColor).to.eql('#0B0C0C')
    expect(config.selectedMarkerColor).to.eql('#d4351c') // not a hex colour, so the default
    expect(config.showSelectedMarkerLabel).to.eql(false)
    expect(config.popupActionColor).to.eql('#1d70b8')
    expect(config.validation).to.eql({ required: false, requiredIf: 'data.hasHome === true', message: 'Choose the home address' })
  })
})
