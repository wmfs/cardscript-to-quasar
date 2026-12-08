/* eslint-env mocha */

const InputMapBuilder = require('./../lib/builders/Input.Map')
const MapBuilder = require('./../lib/builders/Map')
const expect = require('chai').expect

const tests = [
  {
    title: 'minimal map',
    cardScript: {
      id: 'minimal',
      type: 'Input.Map',
      showMarkerLabels: false,
      markers: [
        {
          format: 'OSGridRef',
          x: 'actualX',
          y: 'actualY',
          label: 'Minimal'
        }
      ]
    },
    quasar: [
      '<q-map :id="\'minimal\'" :locked="false" :draggable="false" :mapFlyTo="data.minimalMapFlyTo">',
      '<q-map-circle format="OSGridRef" :x="data?.actualX" :y="data?.actualY" label="Minimal"',
      ':showMarker="true" @x="v => { data.actualX = v }" @y="v => { data.actualY = v }"'
    ]
  },
  {
    title: 'locked minimal map',
    cardScript: {
      id: 'minimal',
      type: 'Input.Map',
      showMarkerLabels: false,
      markers: [
        {
          format: 'OSGridRef',
          x: 'actualX',
          y: 'actualY',
          label: 'Minimal',
          locked: true
        }
      ]
    },
    quasar: [
      '<q-map :id="\'minimal\'" :locked="false" :draggable="false" :mapFlyTo="data.minimalMapFlyTo">',
      '<q-map-circle format="OSGridRef" :x="data?.actualX" :y="data?.actualY" label="Minimal"',
      ':showMarker="true" locked="true">'
    ]
  },
  {
    title: 'minimal map locked with label',
    cardScript: {
      id: 'minimal',
      type: 'Input.Map',
      showMarkerLabels: true,
      markers: [
        {
          format: 'OSGridRef',
          x: 'actualX',
          y: 'actualY',
          label: 'Minimal',
          locked: true
        }
      ]
    },
    quasar: [
      '<q-map :id="\'minimal\'" :locked="false" :draggable="false" :mapFlyTo="data.minimalMapFlyTo">',
      '<q-map-circle format="OSGridRef" :x="data?.actualX" :y="data?.actualY" label="Minimal"',
      ':showMarker="true" locked="true"',
      '<q-btn icon="room" round no-caps unelevated dense style="color: #005ea5;" @click="action(\'MapJumpToXY\', { id: \'data.minimalMapFlyTo\', x: data.actualX, y: data.actualY })"></q-btn>'
    ]
  }
]

describe('Input.Map builder', () => {
  it('build map', () => {
    const cardscript = {
      id: 'minimal',
      type: 'Input.Map',
      showMarkerLabels: false,
      markers: [
        {
          format: 'OSGridRef',
          x: 'actualX',
          y: 'actualY',
          label: 'Minimal'
        }
      ]
    }

    const expectedQuasar = "<div><q-map :id=\"'minimal'\" :locked=\"false\" :draggable=\"false\" :mapFlyTo=\"data.minimalMapFlyTo\"><q-map-circle format=\"OSGridRef\" :x=\"data?.actualX\" :y=\"data?.actualY\" label=\"Minimal\" :showMarker=\"true\" @x=\"v => { data.actualX = v }\" @y=\"v => { data.actualY = v }\"></q-map-circle></q-map></div>"

    const quasar = InputMapBuilder(cardscript, { })
    expect(quasar).to.equal(expectedQuasar)
  })

  it('markers from an array keep their old look by default', () => {
    const quasar = MapBuilder({ id: 'iipMap', type: 'Map', markersArrayPath: 'data.markers' }, { })
    expect(quasar).to.have.string(':color="m.color"')
    expect(quasar).to.not.have.string('shape=')
    expect(quasar).to.not.have.string('popupAction')
  })

  it('markers from an array with shape, colour and a popup button', () => {
    const quasar = MapBuilder({
      id: 'iipMap',
      type: 'Map',
      markersArrayPath: 'data.markers',
      markerShape: 'pin',
      markerColor: '#1d70b8',
      markerActionLabel: "View 'incident'",
      markerOutlineColor: '#0b0c0c',
      popupActionColor: '#1d70b8',
      popupActionTextColor: 'nope'
    }, { })
    expect(quasar).to.have.string('outline-color="#0b0c0c"')
    expect(quasar).to.have.string('popup-action-color="#1d70b8"')
    expect(quasar).to.not.have.string('popup-action-text-color')
    expect(quasar).to.have.string(':color="m.color || \'#1d70b8\'"')
    expect(quasar).to.have.string('shape="pin"')
    expect(quasar).to.have.string(':popupActionLabel="Array.isArray(m.launches) && m.launches.length ? \'View incident\' : null"')
    expect(quasar).to.have.string('@popupAction="start(\'pushCard\', m.launches[0].stateMachineName, m.launches[0].input, m.launches[0].title)"')
  })

  it('a selected marker', () => {
    const quasar = MapBuilder({
      id: 'incSummaryMap',
      type: 'Map',
      selectedMarkerColor: '#d4351c',
      markers: [{ latitude: 'lat', longitude: 'lon', selected: true }]
    }, { })
    expect(quasar).to.have.string(':selected="true" selected-color="#d4351c"')
  })

  it('a selected marker with a label', () => {
    const quasar = MapBuilder({
      id: 'incSummaryMap',
      type: 'Map',
      markers: [{ latitude: 'lat', longitude: 'lon', selected: true, selectedLabel: '{{ data.gazetteer.addressLabel }}' }]
    }, { })
    expect(quasar).to.have.string(':selected-label="data.gazetteer.addressLabel"')
  })

  it('marker details in a panel, with hover tooltips', () => {
    const quasar = MapBuilder({ id: 'iipMap', type: 'Map', markersArrayPath: 'data.markers', markerDetails: 'panel', selectedMarkerColor: '#d4351c' }, { })
    expect(quasar).to.have.string(':marker-panel="true"')
    expect(quasar).to.have.string('selected-color="#d4351c"')
    expect(quasar).to.have.string(':hover-label="Array.isArray(m.label)')
  })

  it('map settings, wording and label font', () => {
    const quasar = MapBuilder({
      id: 'm',
      type: 'Map',
      markersArrayPath: 'data.markers',
      zoom: 14,
      mapHeight: '400px',
      mapText: { close: 'Cau' },
      mapStyles: [{ value: 'streets', label: 'Streets', style: 'mapbox://styles/mapbox/streets-v12' }],
      labelFont: ['DIN Pro Medium'],
      tooltipMaxWidth: '300px',
      scale: true,
      fullscreen: true,
      geolocate: true,
      hidePoi: true
    }, { })
    expect(quasar).to.have.string(':zoom="14"')
    expect(quasar).to.have.string(':height="&quot;400px&quot;"')
    expect(quasar).to.have.string(':text="{&quot;close&quot;:&quot;Cau&quot;}"')
    expect(quasar).to.have.string(':map-styles="[{&quot;value&quot;:&quot;streets&quot;')
    expect(quasar).to.have.string(':label-font="[&quot;DIN Pro Medium&quot;]"')
    expect(quasar).to.have.string('tooltip-max-width="300px"')
    expect(quasar).to.have.string(':scale="true"')
    expect(quasar).to.have.string(':fullscreen="true"')
    expect(quasar).to.have.string(':geolocate="true"')
    expect(quasar).to.have.string(':hide-poi="true"')
  })

  it('ignores a marker colour that is not hex', () => {
    const quasar = MapBuilder({ id: 'iipMap', type: 'Map', markersArrayPath: 'data.markers', markerColor: 'red" onclick="x' }, { })
    expect(quasar).to.have.string(':color="m.color"')
  })

  for (const test of tests) {
    it(test.title, () => {
      const quasar = InputMapBuilder(test.cardScript, { })

      for (const snippet of test.quasar) {
        console.log({ quasar })
        console.log({ snippet })
        expect(quasar).to.have.string(snippet)
      }
    })
  }
})
