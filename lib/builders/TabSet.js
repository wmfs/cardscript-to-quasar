const { colour, line } = require('./../utils/color-reference')
const ComponentBuilder = require('./../utils/Component-builder')
const applyElementLayout = require('./../utils/apply-element-layout')

module.exports = function (definition, options) {
  const {
    id,
    tabs,
    color = 'accent',
    orientation,
    alignment = 'justify',
    shadowed
    // noCaps
  } = definition

  const builder = new ComponentBuilder(definition)

  const classes = []

  let qTabs

  if (orientation === 'vertical') {
    const splitter = builder
      .addTag('q-splitter', { includeClosingTag: false })
      .addAttribute(':model-value', 30)

    const templateBefore = splitter
      .addChildTag('template')
      .addAttribute('v-slot:before', null)

    qTabs = templateBefore
      .addChildTag('q-tabs')
      .addAttribute('vertical', null)
  } else {
    qTabs = builder.addTag('q-tabs')

    classes.push('q-my-md')
  }

  qTabs.addAttribute('no-caps', null)
  qTabs.addAttribute('align', alignment)

  // Agreed tabs (sc-35033): the host app's tokens set the text, tint and bold
  // selected tab. The 4px bar under the selected tab is the indicator.
  qTabs.addAttribute('indicator-color', line(color) || line('brand'))

  if (shadowed) {
    classes.push('shadow-2')
  }

  if (classes.length > 0) {
    qTabs.addAttribute('class', classes.join(' '))
  }

  const tabSetId = `${qTabs.getDataPath()}.${id}TabSet`

  qTabs.addAttribute('v-model', tabSetId)

  let tabIdx = 0

  for (const { title, showWhen, icon, badge } of tabs) {
    const qTab = qTabs
      .addChildTag('q-tab')
      .addAttribute('name', `tab-${tabIdx}`)
      .addAttribute('label', title)

    if (icon) {
      qTab.addAttribute('icon', icon)
    }

    if (showWhen) {
      qTab.addAttribute('v-if', showWhen)
    }

    applyTabAlert(qTab, badge)

    tabIdx++
  }

  let tabPanels

  if (orientation === 'vertical') {
    const templateAfter = builder
      .addTag('template', { includeClosingTag: false })
      .addAttribute('v-slot:after', null)

    tabPanels = templateAfter
      .addChildTag('q-tab-panels', { includeClosingTag: false })
      .addAttribute('vertical', null)
      .addAttribute('class', 'q-ml-md')
  } else {
    tabPanels = builder.addTag('q-tab-panels', { includeClosingTag: false })
  }

  tabPanels
    .addAttribute('v-model', tabSetId)
    .addAttribute('style', 'background: none;')

  applyElementLayout(definition, builder.rootTags[0])

  return builder.compile()
}

function applyTabAlert (qTab, badge) {
  if (!badge) {
    return
  }

  const { icon, showWhen } = badge
  // Badges take colour or color
  const alertColour = colour(badge.colour || badge.color) || 'brand'

  if (showWhen) {
    qTab.addAttribute(':alert', `(${showWhen}) ? '${alertColour}' : false`)
  } else {
    qTab.addAttribute('alert', alertColour)
  }

  if (icon) {
    qTab.addAttribute('alert-icon', icon)
  }
}
