const ComponentBuilder = require('./../utils/Component-builder')
const { hostRequest, expression } = require('./../utils/host-request')
const applyElementLayout = require('./../utils/apply-element-layout')
const stringTemplateParser = require('./../utils/string-template-parser')

function MapBuilder (definition, options) {
  const builder = new ComponentBuilder(definition)

  const map = builder
    .addTag('div')
    .addChildTag('q-map')

  map.addAttribute(':id', `'${definition.id}'` || null)
  map.addAttribute(':locked', definition.type === 'Map')
  map.addAttribute(':draggable', definition.draggable || false)

  const mapFlyToId = map.getDataPath() + '.' + definition.id + 'MapFlyTo'
  map.addAttribute(':mapFlyTo', mapFlyToId)

  // markerDetails 'panel': a clicked marker's details open in a panel over the left of the map, with a tooltip on hover
  if (definition.markerDetails === 'panel') map.addAttribute(':marker-panel', 'true')

  // Optional map settings, passed as they are (see quasar-map-mapbox README)
  for (const [setting, attribute] of Object.entries(MAP_SETTINGS)) {
    if (definition[setting] !== undefined && definition[setting] !== null) map.addAttribute(`:${attribute}`, toAttribute(definition[setting]))
  }

  addStart(map, definition)

  const markers = findMarkers(definition)
  const hasMarkers = markers.length !== 0

  if (hasMarkers) {
    const showDetails = definition.showMarkerLabels || definition.showCentreLabels

    const markerDetails = showDetails
      ? builder.addTag('q-card')
        .addAttribute('flat', null)
        .addChildTag('q-card-section')
        .addChildTag('q-list')
      : null

    for (const [idx, m] of markers.entries()) {
      addLabel(m.format, idx, m, markerDetails, map, builder, definition)
    } // for ...

    // add circles in reverse order, so bottom most label is bottom most circle
    markers.reverse()
    for (const [, m] of markers.entries()) {
      addCircle(m.format, m, map, definition)
    }
  } // if ...

  addMarkerPath(map, definition)

  applyElementLayout(definition, builder.rootTags[0])
  return { builder, map }
} // MapBuilder

function findMarkers (definition) {
  const markers = definition.markers ? [...definition.markers] : []
  if (definition.centre && definition.centre.show) {
    markers.push(definition.centre)
  }
  return markers
} // findMarkers

function addLabel (format, idx, m, markerDetails, map, builder, definition) {
  format = cleanFormat(format)

  if (markerDetails) {
    const item = markerDetails.addChildTag('q-item')

    if (m.showWhen) {
      item.addAttribute('v-if', m.showWhen)
    }

    markerLabel(m, item, definition, format)

    if (definition.type === 'Input.Map' && !m.locked) {
      markerEditButton(definition.id, idx, m, item, map, builder, format)
    }
  }
} // addLabel

function addCircle (format, m, map, definition) {
  format = cleanFormat(format)

  mapCircle(map, m, format, definition)
}

// Marker look, set on the Map element (same names as Input.Address): markerShape 'pin' or 'dot', markerColor as hex
function markerShape (definition) {
  return definition.markerShape === 'pin' ? 'pin' : null
}

function markerColour (definition) {
  return hex(definition.markerColor)
}

// Pin icon in the marker list: same colour as the marker on the map
function listIconColour (m, definition) {
  if (m.selected === true) return hex(m.selectedColor) || hex(definition.selectedMarkerColor) || m.color || markerColour(definition) || '#005ea5'
  return m.color || markerColour(definition) || '#005ea5'
}

function hex (value) {
  const colour = typeof value === 'string' ? value.trim() : ''
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(colour) ? colour : null
}

// Optional hex colours set on the Map element, passed to every marker
const MARKER_COLOURS = {
  markerOutlineColor: 'outline-color',
  popupActionColor: 'popup-action-color',
  popupActionTextColor: 'popup-action-text-color',
  popupSecondaryTextColor: 'popup-secondary-text-color'
}

function addMarkerColours (circle, definition) {
  for (const [setting, attribute] of Object.entries(MARKER_COLOURS)) {
    const colour = hex(definition[setting])
    if (colour) circle.addAttribute(attribute, colour)
  }
  // Text drawn on the map and the hover tooltip
  if (definition.labelFont !== undefined) circle.addAttribute(':label-font', toAttribute(definition.labelFont))
  if (typeof definition.tooltipMaxWidth === 'string' && /^\d+(px|rem|em|%)$/.test(definition.tooltipMaxWidth)) {
    circle.addAttribute('tooltip-max-width', definition.tooltipMaxWidth)
  }
}

// Map element settings -> QMap props
const MAP_SETTINGS = {
  mapStyles: 'map-styles',
  zoom: 'zoom',
  flyToZoom: 'fly-to-zoom',
  geolocationZoom: 'geolocation-zoom',
  mapHeight: 'height',
  panelWidth: 'panel-width',
  focusColor: 'focus-color',
  fitMaxZoom: 'fit-max-zoom',
  recentre: 'recentre',
  mapText: 'text',
  // 'below' (default) or 'overlay': where the Streets / Satellite / 3D switch goes (sc-35457)
  mapStyleSwitch: 'style-switch-position'
}

// JSON is valid JavaScript; escaped so it can sit inside a double-quoted attribute
function toAttribute (value) {
  return JSON.stringify(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
}

// Text is put inside a JS string inside an HTML attribute, so quotes are left out
function quoted (text) {
  return `'${String(text).replace(/['"`\\]/g, '')}'`
}

function cleanFormat (f) {
  if (['LatLon', 'OSGridRef'].includes(f)) return f
  return 'LatLon'
}

const OutBinding = {
  LatLon: ['lng', 'lat'],
  OSGridRef: ['x', 'y']
}

const Bindings = {
  LatLon: ['longitude', 'latitude'],
  OSGridRef: ['x', 'y']
}

const FunctionSuffix = {
  LatLon: 'LatLon',
  OSGridRef: 'XY'
}

const EditLabels = {
  LatLon: ['Longitude', 'Latitude'],
  OSGridRef: ['X', 'Y']
}

const LabelFormatter = {
  LatLon: binding => `parseFloat(${binding}).toFixed(5)`,
  OSGridRef: binding => binding
}

function markerLabel (m, item, definition, format) {
  const [xBinding, yBinding] = Bindings[format]
  const suffix = FunctionSuffix[format]
  const formatter = LabelFormatter[format]

  // pin button
  const pinBtn = item
    .addChildTag('q-item-section')
    .addAttribute('side', null)
    .addAttribute('top', null)
    .addChildTag('q-btn')
    .addAttribute('icon', 'room')
    .addAttribute('round', null)
    .addAttribute('no-caps', null)
    .addAttribute('unelevated', null)
    .addAttribute('dense', null)
    // Same colour as the marker on the map
    .addAttribute('style', `color: ${listIconColour(m, definition)};`)

  if (definition.id) {
    const mapFlyToId = pinBtn.getDataPath() + '.' + definition.id + 'MapFlyTo'
    pinBtn.addAttribute('@click', `action('MapJumpTo${suffix}', { id: '${mapFlyToId}', x: data.${m[xBinding]}, y: data.${m[yBinding]} })`)
  } else {
    pinBtn.addAttribute('@click', '')
  }

  // label
  const label = item.addChildTag('q-item-section')

  if (m.label) {
    label
      .addChildTag('q-item-label')
      .content(m.label)
  }

  const xyLabel = [xBinding, yBinding]
    .map(b => `data.${m[b]}`)
    .map(l => formatter(l))
    .map(f => `{{${f}}}`)
    .join(', ')
  label
    .addChildTag('q-item-label')
    .addAttribute('caption', null)
    .content(xyLabel)
} // markerLabel

function markerEditButton (elementId, idx, m, item, map, builder, format) {
  const [xOut, yOut] = OutBinding[format]
  const [xBinding, yBinding] = Bindings[format]
  const suffix = FunctionSuffix[format]
  const [xLabel, yLabel] = EditLabels[format]

  const mapPrompt = `${map.getDataPath()}.${elementId}_MAP_PROMPT_${idx}`

  // edit button
  item
    .addChildTag('q-item-section')
    .addAttribute('side', null)
    .addChildTag('q-btn')
    .addAttribute('icon', 'edit')
    .addAttribute('round', null)
    .addAttribute('no-caps', null)
    .addAttribute('unelevated', null)
    .addAttribute('dense', null)
    .addAttribute('@click', `action('PromptMap${suffix}Open', { mapPrompt: '${mapPrompt}', x: data.${m[xBinding]}, y: data.${m[yBinding]} })`)

  // dialog
  const dialog = builder
    .addTag('q-dialog')
    .addAttribute('v-model', `${mapPrompt}.show`) // bindToModel
    .addAttribute('persistent', null)

  const dialogCard = dialog.addChildTag('q-card')

  const dialogCardContent = dialogCard.addChildTag('q-card-section')

  dialogCardContent
    .addChildTag('q-input')
    .addAttribute('type', 'number')
    .addAttribute('v-model.number', `${mapPrompt}.${xOut}`)
    .addAttribute('label', xLabel)

  dialogCardContent
    .addChildTag('q-input')
    .addAttribute('type', 'number')
    .addAttribute('v-model.number', `${mapPrompt}.${yOut}`)
    .addAttribute('label', yLabel)

  const dialogCardActions = dialogCard.addChildTag('q-card-actions')

  dialogCardActions
    .addChildTag('q-btn')
    .addAttribute('no-caps', null)
    .addAttribute('unelevated', null)
    .addAttribute('label', 'Cancel')
    .addAttribute('@click', `action('PromptMapCancel', { mapPrompt: '${mapPrompt}' })`)

  dialogCardActions
    .addChildTag('q-btn')
    .addAttribute('no-caps', null)
    .addAttribute('unelevated', null)
    .addAttribute('label', 'Submit')
    .addAttribute('@click', `action('PromptMap${suffix}Submit', { mapPrompt: '${mapPrompt}', xDataPath: '${map.getDataPath()}.${m[xBinding]}', yDataPath: '${map.getDataPath()}.${m[yBinding]}', defaultToGeoLocation: false })`)

  dialogCardActions
    .addChildTag('q-btn')
    .addAttribute('no-caps', null)
    .addAttribute('unelevated', null)
    .addAttribute('label', 'Default to geolocation')
    .addAttribute('@click', `action('PromptMap${suffix}Submit', { mapPrompt: '${mapPrompt}', xDataPath: '${map.getDataPath()}.${m[xBinding]}', yDataPath: '${map.getDataPath()}.${m[yBinding]}', defaultToGeoLocation: true })`)
} // markerEditButton

function mapCircle (map, m, format, definition) {
  const [xBinding, yBinding] = Bindings[format]

  const circle = map
    .addChildTag('q-map-circle')
    .addAttribute('format', format)
    .addAttribute(`:${xBinding}`, `data?.${m[xBinding]}`)
    .addAttribute(`:${yBinding}`, `data?.${m[yBinding]}`)
    .addAttribute('color', m.color || markerColour(definition) || undefined)
    .addAttribute('id', m.id)
    .addAttribute('label', m.label || '')
    .addAttribute(':showMarker', m.showWhen || 'true')

  if (markerShape(definition)) circle.addAttribute('shape', markerShape(definition))
  addMarkerColours(circle, definition)

  // A marker with selected: true looks like the selected address in the address picker: a bigger pin in selectedMarkerColor
  if (m.selected === true) {
    circle.addAttribute(':selected', 'true')
    const selectedColour = hex(m.selectedColor) || hex(definition.selectedMarkerColor)
    if (selectedColour) circle.addAttribute('selected-color', selectedColour)
    // Short label next to the pin, e.g. "{{ data.gazetteer.addressLabel }}"
    if (typeof m.selectedLabel === 'string' && m.selectedLabel.trim()) {
      circle.addAttribute(':selected-label', stringTemplateParser(m.selectedLabel.trim()).replace(/"/g, "'"))
    }
  }

  if (!m.locked) {
    circle
      .addAttribute(`@${xBinding}`, `v => { data.${m[xBinding]} = v }`)
      .addAttribute(`@${yBinding}`, `v => { data.${m[yBinding]} = v }`)
  } else {
    circle.addAttribute('locked', 'true')
  }
} // mapCircle

function addStart (map, definition) {
  addStartCentre(map, definition.centre)

  if (definition.defaultCentreToGeolocation) {
    map.addAttribute(':defaultCentreToGeolocation', true)
  }
} // addStart

function addStartCentre (map, centre) {
  if (!centre) return

  map
    .addAttribute(':centre-longitude', `data.${centre.longitude}`)
    .addAttribute(':centre-latitude', `data.${centre.latitude}`)
} // addStartCentre

function addMarkerPath (map, definition) {
  if (!definition.markersArrayPath) return

  const colour = markerColour(definition)

  const circle = map
    .addChildTag('q-map-circle')
    .addAttribute('v-for', `(m, idx) in ${definition.markersArrayPath}`)
    .addAttribute(':key', 'idx')
    .addAttribute(':format', 'm.format || \'LatLon\'')
    .addAttribute(':longitude', 'm.longitude')
    .addAttribute(':latitude', 'm.latitude')
    .addAttribute(':x', 'm.x')
    .addAttribute(':y', 'm.y')
    .addAttribute(':label', 'm.label')
    // pills under the lines in the marker panel, e.g. [{ text: 'Confidential', color: 'danger', icon: 'lock' }]
    .addAttribute(':tags', 'm.tags')
    .addAttribute(':id', 'm.id')
    .addAttribute(':color', colour ? `m.color || '${colour}'` : 'm.color')
    // eslint-disable-next-line no-template-curly-in-string
    .addAttribute(':showMarker', 'm.showWhen === undefined ? true : parseTemplate(`{{ ${m.showWhen} }}`, { data, m }) === \'true\'')

  if (markerShape(definition)) circle.addAttribute('shape', markerShape(definition))
  addMarkerColours(circle, definition)

  // Colour of a marker when selected, e.g. while its details are open in the panel
  if (hex(definition.selectedMarkerColor)) circle.addAttribute('selected-color', hex(definition.selectedMarkerColor))

  // A List item with showOnMap, when clicked, sets data.<map id>Selected to a marker's id: that marker
  // is drawn as selected, and the map moves to it and shows its details
  // Clicking a marker selects it too, so the List highlights its item; closing its details clears it
  if (definition.id) {
    const selectedPath = `${map.getDataPath()}.${definition.id}Selected`
    circle
      .addAttribute(':selected', `m.selected === true || (m.id !== undefined && m.id !== null && m.id === ${selectedPath})`)
      .addAttribute(':focus-when-selected', 'true')
      .addAttribute('@click', `${selectedPath} = (m.id !== undefined ? m.id : null); ${scrollToItem(definition.id)}`)

    if (definition.markerDetails === 'panel') {
      map.addAttribute('@panelClose', `e => { if (${selectedPath} === e.id) ${selectedPath} = null }`)
    }
  }

  // markerPanelLabel: false: no label beside the selected pin while its details are in the panel
  if (definition.markerDetails === 'panel' && definition.markerPanelLabel === false) {
    circle.addAttribute(':panel-label', 'false')
  }

  // Tooltip on hover: the first two lines of the label
  if (definition.markerDetails === 'panel') {
    circle.addAttribute(':hover-label', 'Array.isArray(m.label) ? m.label.filter(l => l).slice(0, 2) : m.label')
  }

  // markerActionLabel: a button in the marker popup that opens the marker's first launch, like clickToLaunch on a List
  if (definition.markerActionLabel) {
    circle
      .addAttribute(':popupActionLabel', `Array.isArray(m.launches) && m.launches.length ? ${quoted(definition.markerActionLabel)} : null`)
      .addAttribute('@popupAction', hostRequest({ type: 'launch', from: 'clickToLaunch', mode: 'push', launch: expression('m.launches[0]') }))
  }
} // addMarkerPath

module.exports = MapBuilder

// After a marker is clicked: scroll the List item for it (showOnMap with this map) into view,
// within its own scroll area if it has one
function scrollToItem (mapId) {
  const items = `($el && $el.querySelectorAll ? Array.from($el.querySelectorAll('[data-map-id=${mapId}]')) : [])`
  const find = `${items}.find(el => el.dataset.markerId === String(m.id))`
  return `$nextTick(() => { const item = ${find}; if (item) item.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) })`
}
