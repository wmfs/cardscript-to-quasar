/* eslint-env mocha */

const { expect } = require('chai')
const List = require('./../lib/builders/List')
const MapBuilder = require('./../lib/builders/Map')
const Column = require('./../lib/builders/Column')

describe('List media style, Show on map and sticky columns (sc-35457)', function () {
  const definition = {
    id: 'incidents',
    type: 'List',
    listStyle: 'media',
    arrayPath: 'data.incidents',
    clickToLaunch: true,
    imgSrcPath: 'item.image',
    imgPlaceholder: { text: 'No location recorded', icon: 'location_off' },
    templates: {
      label: '{{ item.title }}',
      sublabel: ['{{ item.number }}', '{{ item.address }}'],
      stamp: ['{{ item.time }}', '{{ item.day }}'],
      tags: [{ text: 'Live', color: 'live' }]
    },
    showOnMap: { mapId: 'iipMap', tabSetId: 'mapTabs', tab: 0 }
  }

  it('one card per item, with the image or a placeholder tile', function () {
    const html = List(definition, {})
    expect(html).to.include('v-for="(item, idx) in data.incidents"')
    expect(html).to.include('class="cardscript-media-item"')
    expect(html).to.include('<img v-if="item.image" :src="item.image" alt="" loading="lazy"')
    expect(html).to.include('<div v-else')
    expect(html).to.include('No location recorded')
    expect(html).to.include('name="location_off"')
  })

  it('the label is a link that opens the first launch', function () {
    const html = List(definition, {})
    expect(html).to.include('role="heading" aria-level="3"')
    expect(html).to.include('<a href="#" class="item-label" style="font-size: inherit" @click.prevent="host({ type: \'launch\', from: \'clickToLaunch\', mode: \'push\'')
  })

  it('every sublabel line, and the stamp as one quiet line: top right, or under the lines on a phone', function () {
    const html = List(definition, {})
    expect(html).to.include('item.number')
    expect(html).to.include('item.address')
    expect(html.match(/class="cardscript-media-item__stamp"/g)).to.have.length(2)
    expect(html).to.include('v-if="!$q.screen.lt.sm" class="cardscript-media-item__stamp"')
    expect(html).to.include('v-if="$q.screen.lt.sm" class="cardscript-media-item__stamp"')
    expect(html).to.include('font-size: 15px')
    expect(html).to.not.include('font-weight: 700; font-variant-numeric')
    expect(html).to.include('item.day')
  })

  it('tags, and no Show on map link: the whole item selects its marker, opening the map tab first', function () {
    const html = List(definition, {})
    expect(html).to.include('status-tag bg-danger-container')
    expect(html).to.not.include('Show on map<')
    expect(html).to.include(':tabindex="(item.markerId !== undefined && item.markerId !== null) ? 0 : null"')
    expect(html).to.include("@click=\"(item.markerId !== undefined && item.markerId !== null) && !$event.target.closest('a, button') && (data.mapTabsTabSet = 'tab-0', data.iipMapSelected = null, $nextTick(() => { data.iipMapSelected = item.markerId }))\"")
    expect(html).to.not.match(/@[a-z.]+="if /)
    expect(html).to.include('@keydown.enter.self=')
    expect(html).to.include('Select to show on map')
  })

  it('an item without a marker gets a No location tag, and no hover or selection', function () {
    const html = List(definition, {})
    expect(html).to.include('<span v-if="!(item.markerId !== undefined && item.markerId !== null)" class="status-tag bg-warn-container cardscript-no-location" style="margin-left: auto">No location</span>')
    expect(html).to.include('@mouseenter="data.iipMapHovered = (item.markerId !== undefined && item.markerId !== null) ? item.markerId : null"')
    const custom = List({ ...definition, showOnMap: { mapId: 'iipMap', noLocationText: 'Location not recorded' } }, {})
    expect(custom).to.include('>Location not recorded</span>')
  })

  it('no image column without imgSrcPath, and no map behaviour without showOnMap', function () {
    const html = List({ id: 'l', type: 'List', listStyle: 'media', arrayPath: 'data.x', templates: { label: 'L' } }, {})
    expect(html).to.not.include('cardscript-media-item__image')
    expect(html).to.not.include('cardscript-no-location')
    expect(html).to.not.include('tabindex')
    expect(html).to.not.include('cardscript-media-item__tags')
  })

  it('markers from an array are selected by a Show on map link', function () {
    const html = MapBuilder({ id: 'iipMap', type: 'Map', markersArrayPath: 'data.markers' }, {})
    expect(html).to.include(':selected="m.selected === true || (m.id !== undefined && m.id !== null && m.id === data.iipMapSelected)"')
    expect(html).to.include(':focus-when-selected="true"')
    expect(html).to.include(':tags="m.tags"')
  })

  it('the selected item, and the hovered one, are highlighted the same way', function () {
    const html = List(definition, {})
    expect(html).to.include("(item.markerId !== undefined && item.markerId !== null && item.markerId === data.iipMapSelected) || ((item.markerId !== undefined && item.markerId !== null) && item.markerId === data.iipMapHovered)) ? 'border-left: 4px solid var(--colour-brand, #005EA5); background: var(--colour-page, #f4f8fb); cursor: pointer'")
  })

  it('clicking a marker selects it, and closing its details clears it', function () {
    const html = MapBuilder({ id: 'iipMap', type: 'Map', markersArrayPath: 'data.markers', markerDetails: 'panel' }, {})
    expect(html).to.include('@click="data.iipMapSelected = (m.id !== undefined ? m.id : null); $nextTick(() => { const item = ($el && $el.querySelectorAll ? Array.from($el.querySelectorAll(\'[data-map-id=iipMap]\')) : []).find(el => el.dataset.markerId === String(m.id)); if (item) item.scrollIntoView({ block: \'nearest\', behavior: \'smooth\' }) })"')
    expect(html).to.include('@panelClose="e => { if (data.iipMapSelected === e.id) data.iipMapSelected = null }"')
  })

  it('items say which marker they are for, so a clicked marker can scroll to its item', function () {
    const html = List(definition, {})
    expect(html).to.include('data-map-id="iipMap" :data-marker-id="item.markerId"')
  })

  it('a column with a fixed height and its own scroll bar', function () {
    expect(Column({ type: 'Column', width: 5, height: 'max(400px, calc(100vh - 300px))' }, {})).to.include('height: max(400px, calc(100vh - 300px)); overflow-y: auto; padding-top: 4px; padding-bottom: 4px; padding-right: 4px')
    expect(Column({ type: 'Column', width: 5, height: '10px" onclick="x' }, {})).to.not.include('height')
  })

  it('the map style switch over the map', function () {
    const html = MapBuilder({ id: 'iipMap', type: 'Map', mapStyleSwitch: 'overlay' }, {})
    expect(html).to.include(':style-switch-position="&quot;overlay&quot;"')
  })

  it('a gutter between columns only', function () {
    expect(require('./../lib/builders/ColumnSet')({ type: 'ColumnSet', gutter: 'large' }, {})).to.include('q-col-gutter-x-lg')
  })

  it('a sticky column', function () {
    expect(Column({ type: 'Column', width: 7, sticky: true }, {})).to.include('style="position: sticky; top: 16px; align-self: flex-start"')
    expect(Column({ type: 'Column', width: 7 }, {})).to.not.include('sticky')
  })
})
