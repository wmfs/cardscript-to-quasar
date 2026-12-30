const dottie = require('dottie')
const { hostRequest, expression } = require('./utils/host-request')
const builders = require('./builders')
const { helpers, pluginBuilder, pluginSummaryFields } = require('./plugins')

const cardListTracker = require('./utils/card-list-tracker')
const annotatePath = require('./utils/annotate-path')
const errorSummary = require('./utils/error-summary')
const messageTitle = require('./utils/message-title')
const { askFor } = require('./utils/apply-form-field')
const { scanCard } = require('./utils/lookups')

const { visibility } = require('@wmfs/cardscript-schema')
const { cloneDeep } = require('lodash')
const { cardListDataPath, followUps, shownWhen, showWhenOf } = visibility
const ONE_TAB = '  '
const INDENT = '  '
const CONTAINERS = {
  Container: {
    endTemplate: '</q-card-section></q-card>',
    arrayPath: 'items'
  },
  Column: {
    endTemplate: '</div>',
    arrayPath: 'items'
  },
  ColumnSet: {
    endTemplate: '</div>',
    arrayPath: 'columns'
  },
  TabSet: {
    endTemplate: '</q-tab-panels>',
    arrayPath: 'tabs'
  },
  Tab: {
    endTemplate: '</q-tab-panel>',
    arrayPath: 'items'
  },
  // Stepper: {
  //   endTemplate: '</q-stepper>',
  //   arrayPath: 'steps'
  // },
  // Step: {
  //   endTemplate: '</q-step>',
  //   arrayPath: 'items'
  // },
  Collapsible: {
    endTemplate: '</q-card-section></q-card></q-expansion-item>',
    arrayPath: 'card.body'
  },
  // Timeline: {
  //   endTemplate: '</q-timeline>',
  //   arrayPath: 'items'
  // },
  TimelineEntry: {
    endTemplate: '</q-timeline-entry>',
    arrayPath: 'items'
  },
  // AdaptiveCard: {
  //   endTemplate: '</div></div>',
  //   arrayPath: 'body'
  // },
  ImageSet: {
    endTemplate: '</div>',
    arrayPath: 'images'
  }
}

module.exports = function (cardscript, options) {
  if (!options) options = {}
  if (!Object.prototype.hasOwnProperty.call(options, 'fieldLabelWidth')) {
    options.fieldLabelWidth = 12
  }
  if (!Object.prototype.hasOwnProperty.call(options, 'imageSourceTemplate')) {
    options.imageSourceTemplate = 'url(${imagePath})' // eslint-disable-line
  }

  // A card that failed to build mustn't leave the next one inside its card list
  cardListTracker.cardLists = []

  // Lookups by id: Pagination, List and Table name a lookup (sc-35263)
  const { lookups } = scanCard(cardscript)
  options.lookups = lookups
  options.executeCount = 0

  let template = '<div>\n'
  let depth = 0

  // Inputs in card order, for the error summary (sc-34877). Not those in card lists:
  // their data isn't validated at the top level.
  const summaryFields = []

  // Follow-ups are built with the ChoiceSet they show under, not where they are in the card (sc-34906)
  const followUpsOf = followUps(cardscript.body)
  const placed = new Set([...followUpsOf.values()].flat())

  function buildFollowUps (element) {
    return (followUpsOf.get(element) || []).map(followUp => {
      const before = template
      template = ''
      placed.delete(followUp)
      parseElement(followUp)
      placed.add(followUp)
      const built = template
      template = before
      return { value: followUp.showUnder.value, showWhen: withCondition(followUp).showWhen, template: built.trim() }
    })
  }

  // showUnder also says when an input shows, so its builder is given that as a showWhen
  function withCondition (element) {
    if (!element.showUnder) return element
    const list = cardListTracker.insideACardList() ? cardListTracker.getCurrentCardList() : null
    return { ...element, showWhen: showWhenOf(element, list ? cardListDataPath(list) : 'data') }
  }

  function parseElement (element, idx) {
    if (placed.has(element)) return

    const topLevel = !cardListTracker.insideACardList()
    // A plugin element can validate several inputs (e.g. Input.Address and its manual entry fields)
    const fromPlugin = topLevel && element.id ? pluginSummaryFields(element) : undefined
    if (fromPlugin) {
      summaryFields.push(...fromPlugin.map(f => ({ ...f, title: messageTitle(f.title) })))
    } else if (topLevel && typeof element.type === 'string' && element.type.startsWith('Input.') && element.id) {
      summaryFields.push({ id: element.id, title: messageTitle(element.title), ask: askFor(element) })
    }

    let indent = INDENT

    for (let i = 0; i < depth; i++) {
      indent += ONE_TAB
    }

    const builder = builders[element.type] || pluginBuilder(element.type)
    if (builder) {
      try {
        const elementOptions = followUpsOf.has(element) ? { ...options, followUps: buildFollowUps(element) } : options
        let lines = builder.conversionFunction(withCondition(element), elementOptions, idx)
        if (element.__csPath !== undefined) lines = annotatePath(lines, element.__csPath)
        template += `${indent}${lines}\n`
      } catch (originalError) {
        console.error('CARDSCRIPT-TO-QUASAR: FAILED TO BUILD ELEMENT')
        console.error('---------------------------------------------')
        const id = element.id || 'No ID!'
        console.error(JSON.stringify(element, null, 2))
        let title, name
        if (cardscript.templateMeta) {
          title = cardscript.templateMeta.title || 'Untitled'
          name = cardscript.templateMeta.name || 'No name'
          console.error(cardscript.templateMeta)
        } else {
          title = 'Untitled'
          name = 'No name'
        }
        const newError = new Error(
          `Failed to compile Cardscript ${element.type} element '${id}' in ${title} (${name}): ${originalError.toString()}`
        )
        throw newError
      }
    } else {
      console.log('CARDSCRIPT-TO-QUASAR')
      console.log('--------------------')
      console.log(`Unknown type of builder: ${element.type}`)
      console.log(`Element: ${JSON.stringify(element)}`)
    }

    if (Object.keys(CONTAINERS).includes(element.type)) {
      depth++
      const array = dottie.get(element, CONTAINERS[element.type].arrayPath)
      if (Array.isArray(array)) {
        array.forEach(parseElement)
      }
      template += `${indent}${CONTAINERS[element.type].endTemplate}`
      depth--
    }

    if (element.type === 'TabSet' && element.orientation === 'vertical') {
      template += '</template></q-splitter>'
    }

    if (element.type === 'Stepper' && element.id) {
      depth++
      options.StepperId = `${element.id}Stepper`

      element.steps.forEach((step, idx) => {
        template += builders.Step.conversionFunction(step, options, idx)
        step.items.forEach(parseElement)

        const next = idx < element.steps.length - 1
        const previous = idx > 0

        if (next || previous) {
          // If we add `showWhen` then we'll need to do something special
          // when clicking next/previous buttons to skip over hidden steps

          template += '<q-stepper-navigation>'

          if (previous) {
            const def = { title: 'Previous', type: 'Action.PreviousTab' }
            template += builders['Action.PreviousTab'].conversionFunction(def, { ...options, internalOnClick: `data.${options.StepperId} = ${idx - 1}` }, idx)
          }

          if (next) {
            const def = { title: 'Next', type: 'Action.NextTab' }
            template += builders['Action.NextTab'].conversionFunction(def, { ...options, internalOnClick: `data.${options.StepperId} = ${idx + 1}` }, idx)
          }

          template += '</q-stepper-navigation>'
        }

        template += '</q-step>'
      })

      template += '</q-stepper>'
      options.StepperId = null
      depth--
    }

    if (element.type === 'ActionSet') {
      depth++

      options.ActionSet = true
      options.ActionStyle = element.actionStyle || 'list'

      if (element.launchesPath) {
        const onClick = `@click="${hostRequest({ type: 'launch', from: 'launchesPath', mode: 'push', launch: expression('launch') })}"`
        const loop = `v-for="(launch, idx) in ${element.launchesPath}"`
        const key = ':key="idx"'

        if (options.ActionStyle === 'dropdown' || options.ActionStyle === 'list') {
          let item = `<q-item ${loop} ${key} ${onClick} `

          if (options.ActionStyle === 'dropdown') {
            item += 'clickable '
          } else if (options.ActionStyle === 'list') {
            item += 'class="item-label q-px-none" '
          }

          item += '><q-item-section><q-item-label>{{launch.title}}</q-item-label></q-item-section></q-item>'

          template += item
        } else {
          template += `<q-btn ${loop} ${key} ${onClick} :label="launch.title" color="brand" text-color="white" unelevated no-caps class="q-mb-sm q-mr-sm action-btn action-btn--primary" />`
        }
      } else {
        dottie.get(element, 'actions').forEach(parseElement)
      }

      if (options.ActionStyle === 'dropdown' || options.ActionStyle === 'list') template += '</q-list>'
      if (options.ActionStyle === 'dropdown') template += '</q-btn-dropdown>'

      options.ActionSet = false
      options.ActionStyle = null

      template += '</div>'

      depth--
    }

    if (element.type === 'AdaptiveCard') {
      depth++
      element.body.forEach(parseElement)
      const el = cloneDeep(element)
      el.type = 'EndAdaptiveCard'
      parseElement(el)
      depth--
    }

    if (element.type === 'CardList') {
      depth++
      element.card.body.forEach(parseElement)
      parseElement({ type: 'EndCardList', actions: element.card.actions || [] })
      depth--
    }

    if (element.type === 'Timeline') {
      if (element.arrayPath) {
        const loop = `v-for="(item, idx) in ${element.arrayPath}"`
        const key = ':key="idx"'

        template += `<template ${loop} ${key}>`
      }

      element.items.forEach(parseElement)

      if (element.arrayPath) {
        template += '</template>'
      }

      template += '</q-timeline>'
    }
  }

  if (cardscript.body) {
    cardscript.body.forEach(parseElement)
  }

  // The card's own actions. The host app keeps them on screen on long forms (sc-35216)
  if (cardscript.actions) {
    template += '<div class="card-actions q-mt-md">'
    // Problems on the left, while any field is in error after a submit
    if (summaryFields.length > 0) template += errorSummary.problemCount(summaryFields, shownWhen(cardscript.body))
    cardscript.actions.forEach(parseElement)
    template += '</div>'
  }

  template += '</div>'

  // Error summary at the top of the card
  if (summaryFields.length > 0) {
    template = '<div>\n' + errorSummary(summaryFields, shownWhen(cardscript.body)) + '\n' + template.slice('<div>\n'.length)
  }

  return { template }
}

// For plugin builders and tools that run them directly (sc-34960)
module.exports.helpers = helpers
module.exports.pluginBuilder = pluginBuilder
