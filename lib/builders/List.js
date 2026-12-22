const ComponentBuilder = require('./../utils/Component-builder')
const { hostRequest, expression } = require('./../utils/host-request')
const applyElementLayout = require('./../utils/apply-element-layout')
const { inspect } = require('./../utils/local-util')
const { applyTags } = require('./../utils/apply-tags')
const applyLaunches = require('./../utils/apply-launches')
const applySpacing = require('./../utils/apply-spacing')
const { fill } = require('../utils/color-reference')
const { token } = require('../utils/design-tokens')
const applyLookupResults = require('../utils/apply-lookup-results')

module.exports = function (definition, options) {
  if (definition.selectionClearable === undefined || definition.selectionClearable === null) {
    definition.selectionClearable = true
  }

  const {
    listStyle = 'list',
    spacing
  } = definition

  const builder = new ComponentBuilder(definition)
  const parent = builder.addTag('div')
  const target = applyLookupResults(parent, definition, options)

  if (listStyle === 'list') {
    renderList(target, definition)
  } else if (listStyle === 'media') {
    renderMedia(target, definition)
  } else {
    renderCards(target, definition)
  }

  applySpacing({ spacing, source: parent })

  // spacing is applied above, so only the separator here
  applyElementLayout({ separator: definition.separator }, builder.rootTags[0])

  return builder.compile()
}

function renderList (parent, definition) {
  const {
    arrayPath,
    templates,
    showLaunches,
    clickToLaunch,
    selectionType,
    selectionClearable,
    validation,
    notFoundText
  } = definition

  // A lookup's results block has its own count and "No results"
  if (!definition.lookup) {
    if (notFoundText) noResults(parent, definition)
    totalResults(parent, definition)
  }
  selectAll(parent, definition)

  const list = parent
    .addChildTag('q-list')
    .addAttribute('v-if', `${arrayPath} && ${arrayPath}.length`)

  const item = list
    .addChildTag('q-item')
    .addAttribute('v-for', `(item, idx) in ${arrayPath}`)
    .addAttribute(':key', 'idx')
    // Even padding on every screen size, and a 1px divider between items (sc-34748)
    .addAttribute('style', `padding: ${token('space-3')} 0`)
    .addAttribute(':style', `idx > 0 ? 'border-top: 1px solid ${token('colour-border')}' : ''`)

  if (selectionType) applySelection(item, definition)
  applyAvatar(item, definition)

  if (templates) {
    const { label, sublabel, stamp, tags } = templates

    const itemSection = item.addChildTag('q-item-section')

    if (label) {
      const itemLabel = itemSection
        .addChildTag('q-item-label')
        .content(label)

      if (clickToLaunch) {
        applyClickToLaunch(itemLabel)
      } else {
        itemLabel.addAttribute('class', 'item-label-non-link')
      }
    }

    if (sublabel) {
      const sublabels = Array.isArray(sublabel) ? sublabel : [sublabel]

      for (const s of sublabels) {
        itemSection
          .addChildTag('q-item-label')
          .addAttribute('caption', null)
          .addAttribute('lines', 1)
          .content(s)
      }
    }

    if (stamp) {
      item
        .addChildTag('q-item-section')
        .addAttribute('side', null)
        .addAttribute('top', null)
        .content(stamp)
    }

    if (tags) applyListTags(itemSection, definition)
  }

  if (showLaunches) {
    const launchesParent = item
      .addChildTag('q-item-section')
      .addAttribute('side', null)
      .addAttribute('top', null)

    applyLaunches(launchesParent, definition)
  }
  if (selectionClearable && selectionType === 'multi') applyClearSelection(list, definition)
  if (validation) applyValidation(list, definition)
} // renderList

function renderCards (parent, definition) {
  const {
    arrayPath,
    imgSrcPath,
    templates,
    showLaunches,
    clickToLaunch,
    selectionType,
    selectionClearable,
    validation,
    notFoundText
  } = definition

  if (notFoundText) noResults(parent, definition)
  totalResults(parent, definition)
  selectAll(parent, definition)

  const div = parent
    .addChildTag('div')
    .addAttribute('class', 'row justify-start')
    .addAttribute('v-if', `${arrayPath} && ${arrayPath}.length`)

  const card = div
    .addChildTag('q-card')
    .addAttribute('v-for', `(item, idx) in ${arrayPath}`)
    .addAttribute(':key', 'idx')
    .addAttribute('style', 'max-width: 300px;')
    .addAttribute('class', 'q-mb-md q-mr-md')

  if (imgSrcPath) card.addChildTag('img', { isSelfClosingTag: true }).addAttribute(':src', imgSrcPath)

  const headerCardSection = card.addChildTag('q-card-section')
  const divRow = headerCardSection
    .addChildTag('div')
    .addAttribute('class', 'row items-center no-wrap')

  if (selectionType) {
    applySelection(divRow, definition)
  }

  if (templates) {
    const { label, sublabel, stamp, tags } = templates

    const headerCol = divRow
      .addChildTag('div')
      .addAttribute('class', 'col q-pr-sm')

    if (label) {
      const labelDiv = headerCol
        .addChildTag('div')
        .content(label)

      if (clickToLaunch) {
        applyClickToLaunch(labelDiv)
      } else {
        labelDiv.addAttribute('class', 'item-label-non-link')
      }
    }

    const sublabels = []

    if (sublabel) {
      if (Array.isArray(sublabel)) {
        sublabels.push(...sublabel)
      } else {
        sublabels.push(sublabel)
      }
    }

    if (stamp) {
      sublabels.push(stamp)
    }

    if (sublabels.length > 0) {
      const bodyCardSection = card.addChildTag('q-card-section')

      for (const s of sublabels) {
        bodyCardSection
          .addChildTag('div')
          .addAttribute('class', 'text-caption text-subtle')
          .content(s)
      }
    }

    if (tags) {
      applyListTags(card, definition)
    }
  }

  if (showLaunches) {
    const launchesParent = divRow
      .addChildTag('div')
      .addAttribute('class', 'col-auto')

    applyLaunches(launchesParent, definition)
  }

  if (selectionClearable && selectionType === 'multi') {
    applyClearSelection(parent.addChildTag('div'), definition)
  }

  if (validation) {
    applyValidation(parent.addChildTag('div'), definition)
  }
} // renderCards

// listStyle 'media' (sc-35457): one full-width card per item, for lists of things with a place,
// e.g. incidents. An image on the left (imgSrcPath, or a tile with imgPlaceholder when there's no image),
// the label as a link, sublabel lines, the stamp top right (under the sublabels on a phone) and a row of tags,
// with showOnMap: the whole item selects its marker on a Map (see applyShowOnMap).
function renderMedia (parent, definition) {
  const {
    arrayPath,
    imgSrcPath,
    imgPlaceholder,
    templates = {},
    clickToLaunch,
    showOnMap,
    notFoundText
  } = definition

  if (!definition.lookup) {
    if (notFoundText) noResults(parent, definition)
    totalResults(parent, definition)
  }

  const phone = '$q.screen.lt.sm'

  const list = parent
    .addChildTag('div')
    .addAttribute('class', 'cardscript-media-list')
    .addAttribute('role', 'list')
    .addAttribute('style', `display: flex; flex-direction: column; gap: ${token('space-3')}`)
    .addAttribute('v-if', `${arrayPath} && ${arrayPath}.length`)

  const item = list
    .addChildTag('div')
    .addAttribute('v-for', `(item, idx) in ${arrayPath}`)
    .addAttribute(':key', 'idx')
    .addAttribute('role', 'listitem')
    .addAttribute('class', 'cardscript-media-item')
    .addAttribute('style', `position: relative; display: flex; background: ${token('colour-surface')}; border: 1px solid ${token('colour-border-strong')}; border-radius: 4px; overflow: hidden`)

  if (showOnMap && showOnMap.mapId) applyShowOnMap(item, definition)

  if (imgSrcPath) {
    const media = item
      .addChildTag('div')
      .addAttribute('class', 'cardscript-media-item__image')
      .addAttribute(':style', `'flex: none; position: relative; background: ${token('colour-neutral')}; width: ' + (${phone} ? '104px' : '160px')`)

    media
      .addChildTag('img', { isSelfClosingTag: true })
      .addAttribute('v-if', imgSrcPath)
      .addAttribute(':src', imgSrcPath)
      .addAttribute('alt', '')
      .addAttribute('loading', 'lazy')
      .addAttribute('style', 'position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block')

    if (imgPlaceholder) {
      const placeholder = media
        .addChildTag('div')
        .addAttribute('v-else', null)
        .addAttribute('style', `position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${token('space-1')}; padding: ${token('space-2')}; text-align: center; font-size: 13px; line-height: 1.3; color: ${token('colour-text-secondary')}`)

      if (imgPlaceholder.icon) {
        placeholder
          .addChildTag('q-icon')
          .addAttribute('name', imgPlaceholder.icon)
          .addAttribute('size', '22px')
          .addAttribute('aria-hidden', 'true')
      }
      if (imgPlaceholder.text) placeholder.addChildTag('span').content(imgPlaceholder.text)
    }
  }

  const body = item
    .addChildTag('div')
    .addAttribute(':style', `'flex: 1; min-width: 0; display: flex; flex-direction: column; padding: ' + (${phone} ? '${token('space-3')} 14px' : '14px 20px')`)

  const top = body
    .addChildTag('div')
    .addAttribute(':style', `'display: flex; gap: ' + (${phone} ? '${token('space-3')}' : '${token('space-6')}')`)

  const text = top
    .addChildTag('div')
    .addAttribute('style', 'flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px')

  const { label, sublabel, stamp, tags } = templates

  if (label) {
    const heading = text
      .addChildTag('div')
      .addAttribute('role', 'heading')
      .addAttribute('aria-level', '3')
      .addAttribute('style', 'font-size: 19px; line-height: 1.3; font-weight: 700')

    if (clickToLaunch) {
      heading
        .addChildTag('a')
        .addAttribute('href', '#')
        .addAttribute('class', 'item-label')
        // the heading sets the size (item-label makes list labels larger)
        .addAttribute('style', 'font-size: inherit')
        .addAttribute('@click.prevent', hostRequest({ type: 'launch', from: 'clickToLaunch', mode: 'push', launch: expression('Array.isArray(item.launches) && item.launches.length ? item.launches[0] : null') }))
        .content(label)
    } else {
      heading.addChildTag('span').content(label)
    }
  }

  for (const s of toArray(sublabel)) {
    text
      .addChildTag('div')
      .addAttribute('class', 'cardscript-media-item__line')
      .addAttribute('style', 'overflow-wrap: anywhere')
      .content(s)
  }

  // The stamp (e.g. "Called today, 11:08") is one quiet line: top right next to the title,
  // or under the sublabel lines on a phone, so the title keeps the width
  const stamps = toArray(stamp)
  if (stamps.length) {
    const stampStyle = `font-size: 15px; line-height: 1.3; color: ${token('colour-text-secondary')}; font-variant-numeric: tabular-nums`

    const side = top
      .addChildTag('div')
      .addAttribute('v-if', `!${phone}`)
      .addAttribute('class', 'cardscript-media-item__stamp')
      .addAttribute('style', `flex: none; text-align: right; white-space: nowrap; ${stampStyle}`)
    for (const s of stamps) side.addChildTag('div').content(s)

    const under = text
      .addChildTag('div')
      .addAttribute('v-if', phone)
      .addAttribute('class', 'cardscript-media-item__stamp')
      .addAttribute('style', stampStyle)
    for (const s of stamps) under.addChildTag('div').content(s)
  }

  const hasTags = Array.isArray(tags) && tags.length
  if (hasTags || showOnMap) {
    const row = body
      .addChildTag('div')
      .addAttribute('class', 'cardscript-media-item__tags')
      .addAttribute('style', `display: flex; flex-wrap: wrap; align-items: center; margin-top: auto; padding-top: ${token('space-2')}`)

    if (hasTags) applyTags(row, tags)
    if (showOnMap && showOnMap.mapId) applyNoLocation(row, definition)
  }
} // renderMedia

// showOnMap (sc-35457): the whole item selects its marker on a Map in the same card. The Map
// draws the marker as selected and moves to it (see Map-base). Hovering an item looks the same
// as selecting it. Click (or Enter / Space when focused) selects; the label link still launches.
// Selected is set to null first, so choosing the same item again moves the map back to it.
// tabSetId/tab: the tab the map is on, opened first (e.g. the Map tab on a phone).
// Items without a marker can't be hovered or selected, and get a "No location" tag instead.
function applyShowOnMap (item, definition) {
  const {
    mapId,
    markerIdPath = 'item.markerId',
    tabSetId,
    tab,
    selectHint = 'Select to show on map'
  } = definition.showOnMap

  const dataPath = item.getDataPath()
  const selectedPath = `${dataPath}.${mapId}Selected`
  const hoveredPath = `${dataPath}.${mapId}Hovered`
  const canSelect = selectableCheck(definition.showOnMap)
  const selected = selectedMarkerCheck(item, definition.showOnMap)

  const steps = []
  if (tabSetId !== undefined && tab !== undefined) steps.push(`${dataPath}.${tabSetId}TabSet = 'tab-${tab}'`)
  steps.push(`${selectedPath} = null`)
  steps.push(`$nextTick(() => { ${selectedPath} = ${markerIdPath} })`)
  // one expression (the runtime template compiler takes no statements such as if)
  const select = `(${steps.join(', ')})`

  const highlight = `border-left: 4px solid ${token('colour-brand')}; background: ${token('colour-page')}`

  item
    .addAttribute(':style', `(${selected} || (${canSelect} && ${markerIdPath} === ${hoveredPath})) ? '${highlight}; cursor: pointer' : (${canSelect} ? 'cursor: pointer' : '')`)
    .addAttribute(':aria-current', `${selected} ? 'true' : null`)
    .addAttribute(':tabindex', `${canSelect} ? 0 : null`)
    .addAttribute('@mouseenter', `${hoveredPath} = ${canSelect} ? ${markerIdPath} : null`)
    .addAttribute('@mouseleave', `${hoveredPath} = null`)
    // a click on the label link (or any other link or button in the item) does its own thing
    .addAttribute('@click', `${canSelect} && !$event.target.closest('a, button') && ${select}`)
    .addAttribute('@keydown.enter.self', `${canSelect} && ${select}`)
    .addAttribute('@keydown.space.self.prevent', `${canSelect} && ${select}`)
    // so a marker clicked on the map can scroll its item into view (see Map-base)
    .addAttribute('data-map-id', mapId)
    .addAttribute(':data-marker-id', markerIdPath)

  // what the focused item does, for screen readers
  item
    .addChildTag('span')
    .addAttribute('v-if', canSelect)
    .addAttribute('style', 'position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap')
    .content(selectHint)
} // applyShowOnMap

// "No location" tag at the bottom right of an item that has no marker to show on the map
function applyNoLocation (row, definition) {
  const { noLocationText = 'No location' } = definition.showOnMap

  row
    .addChildTag('span')
    .addAttribute('v-if', `!${selectableCheck(definition.showOnMap)}`)
    .addAttribute('class', 'status-tag bg-warn-container cardscript-no-location')
    .addAttribute('style', 'margin-left: auto')
    .content(noLocationText)
} // applyNoLocation

// Whether an item can be shown on the map: showWhen, or it has a marker id
function selectableCheck ({ showWhen, markerIdPath = 'item.markerId' }) {
  return `(${showWhen || `${markerIdPath} !== undefined && ${markerIdPath} !== null`})`
}

// Whether an item's marker is the one selected on its map
function selectedMarkerCheck (tag, { mapId, markerIdPath = 'item.markerId' }) {
  const selectedPath = `${tag.getDataPath()}.${mapId}Selected`
  return `(${markerIdPath} !== undefined && ${markerIdPath} !== null && ${markerIdPath} === ${selectedPath})`
}

function toArray (value) {
  if (value === undefined || value === null || value === '') return []
  return Array.isArray(value) ? value : [value]
}

function applyListTags (parent, definition) {
  const {
    templates,
    listStyle = 'list'
  } = definition

  // tags: a list of tags (sc-35116, renamed from badge in sc-35436)
  const { tags } = templates

  if (Array.isArray(tags) && tags.length) {
    const container = parent.addChildTag(listStyle === 'list' ? 'q-item-label' : 'q-card-section')
    applyTags(container, tags)
  }
} // applyListTags

function applyClickToLaunch (element) {
  element
    .addAttribute('class', 'item-label')
    .addAttribute('@click', hostRequest({ type: 'launch', from: 'clickToLaunch', mode: 'push', launch: expression('Array.isArray(item.launches) && item.launches.length ? item.launches[0] : null') }))
} // applyClickToLaunch

function applySelection (parent, definition) {
  const {
    id,
    listStyle = 'list',
    selectionType,
    rowKey,
    onSelectionEndpoint,
    arrayPath,
    selectionMax = 0,
    selectionShowWhen
  } = definition

  const section = listStyle === 'list'
    ? parent
      .addChildTag('q-item-section')
      .addAttribute('side', null)
      .addAttribute('top', null)
    : parent
      .addChildTag('div')
      .addAttribute('class', 'col-auto')

  if (selectionShowWhen) section.addAttribute('v-if', selectionShowWhen)

  const option = section.addChildTag(selectionType === 'single' ? 'q-radio' : 'q-checkbox')

  const destPath = `${parent.getDataPath()}.${id}`

  if (selectionType === 'multi') {
    option.addAttribute(':model-value', rowKey ? `${destPath}.includes(item.${rowKey})` : `!!${destPath}.find(r => hashSum(r) === hashSum(item))`)
  } else if (selectionType === 'single') {
    option.addAttribute(':val', rowKey ? `item.${rowKey}` : 'item')
    option.addAttribute(':model-value', `${destPath}`)
  }

  const select = `action('ListSelection', { idx, sourcePath: '${arrayPath}', destPath: '${destPath}', selectionMax: ${selectionMax}, selectionType: '${selectionType}', rowKey: '${rowKey}' })`
  const fetch = onSelectionEndpoint ? `, ${hostRequest({ type: 'fetch', from: 'List', endpoint: onSelectionEndpoint })}` : ''

  option.addAttribute('@update:model-value', `${select}${fetch}`)
} // applySelection

function applyClearSelection (parent, definition) {
  const { id } = definition

  const destPath = `${parent.getDataPath()}.${id}`

  parent
    .addChildTag('q-item-label')
    .addAttribute('v-if', `${destPath}.length > 0`)
    .addAttribute('header', null)
    .addAttribute('class', 'q-px-none')
    .content(`{{${destPath}.length}} selected`)
    .addChildTag('q-btn')
    .addAttribute('@click', `action('ClearArraySelection', '${destPath}')`)
    .addAttribute('dense', null)
    .addAttribute('outline', null)
    .addAttribute('no-caps', null)
    .addAttribute('unelevated', null)
    .addAttribute('color', 'brand')
    .addAttribute('class', 'q-ml-md')
    .content('Clear all')
} // applyClearSelection

function applyValidation (parent, definition) {
  const { id } = definition

  const destPath = `${parent.getDataPath()}.${id}`

  parent.addAttribute(':style', `v$.${destPath}.$error ? 'border: 1px solid ${token('colour-danger')};' : ''`)
} // applyValidation

function noResults (parent, definition) {
  const {
    arrayPath,
    notFoundText
  } = definition

  parent
    .addChildTag('div')
    .addAttribute('v-if', `!${arrayPath} || ${arrayPath}.length === 0`)
    .content(notFoundText)
} // noResults

function totalResults (parent, definition) {
  const { arrayPath, showTotal } = definition

  if (showTotal) {
    parent
      .addChildTag('q-item-label')
      .addAttribute('v-if', `${arrayPath} && ${arrayPath}.length`)
      .addAttribute('header', null)
      .addAttribute('class', 'q-px-none')
      .content(`{{ ${arrayPath}.length }} total results`)
  }
} // totalResults

function selectAll (parent, definition) {
  const {
    id,
    rowKey,
    selectionType,
    selectionMax = 0,
    arrayPath
  } = definition

  if (selectionType === 'multi' && selectionMax === 0) {
    const item = parent.addChildTag('q-item')

    const destPath = `${item.getDataPath()}.${id}`

    item
      .addAttribute('v-if', `${arrayPath}.length > 0`)
      .addAttribute('class', 'non-link-item  q-px-none')

      .addChildTag('q-item-section')
      .addAttribute(':side', true)
      .addChildTag('q-checkbox')
      .addAttribute(':model-value', `${arrayPath}.every(row => ${rowKey ? `${destPath}.includes(row.${rowKey})` : `!!${destPath}.find(r => hashSum(r) === hashSum(row))`})`)
      .addAttribute('@update:model-value', `action('ListSelectAll', ${inspect({ destPath: `${destPath}`, sourcePath: arrayPath, rowKey })})`)

      .addChildTag('q-item-section')
      .addChildTag('q-item-label')
      .addAttribute('class', 'item-label-non-link')
      .content(`Select all {{${arrayPath}.length}} result{{${arrayPath}.length === 1 ? '' : 's'}} below`)
  }
} // selectAll

function applyAvatar (item, definition) {
  const { avatar } = definition

  if (avatar) {
    let itemSection = null
    const avatars = Array.isArray(avatar) ? avatar : [avatar]
    for (const a of avatars) {
      const { type, source, sourcePath, color, showWhen } = a

      if (['icon', 'letter', 'image'].includes(type) && (source || sourcePath)) {
        if (!itemSection) {
          itemSection = item
            .addChildTag('q-item-section') // left section
            .addAttribute('top', null)
            .addAttribute('avatar', null)
        }

        if (type === 'icon') {
          const icon = itemSection
            .addChildTag('q-icon')
            .addAttribute('color', 'brand')

          if (showWhen) icon.addAttribute('v-if', showWhen)
          if (source) icon.addAttribute('name', source)
          if (sourcePath) icon.addAttribute(':name', sourcePath)
        }

        if (type === 'letter') {
          const letter = itemSection
            .addChildTag('q-avatar')

          const { color: letterColor, textColor } = fill(color) || fill('accent')
          letter.addAttribute('color', letterColor)
          letter.addAttribute('text-color', textColor)

          if (showWhen) letter.addAttribute('v-if', showWhen)
          if (source) letter.content(source)
          if (sourcePath) letter.content(`{{ ${sourcePath} }}`)
        }

        if (type === 'image') {
          const imageParent = itemSection.addChildTag('q-avatar')
          if (showWhen) imageParent.addAttribute('v-if', showWhen)

          const image = imageParent.addChildTag('img', { isSelfClosingTag: true })
          if (source) image.addAttribute('src', source)
          if (sourcePath) image.addAttribute(':src', sourcePath)
        }
      }
    }
  }
} // applyAvatar
