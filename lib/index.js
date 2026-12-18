const dottie = require('dottie')
const { hostRequest, expression } = require('./utils/host-request')
const builders = require('./builders')
const { helpers, pluginBuilder } = require('./plugins')

const cardListTracker = require('./utils/card-list-tracker')
const annotatePath = require('./utils/annotate-path')
const apiLookupTracker = require('./utils/api-lookup-tracker')
const errorSummary = require('./utils/error-summary')
const messageTitle = require('./utils/message-title')
const shownWhen = require('./utils/shown-when')
const { askFor } = require('./utils/apply-form-field')

const { cloneDeep } = require('lodash')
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

  let template = '<div>\n'
  let depth = 0

  // Inputs in card order, for the error summary (sc-34877). Not those in card lists or API lookups:
  // their data isn't validated at the top level.
  const summaryFields = []

  function parseElement (element, idx) {
    if (typeof element.type === 'string' && element.type.startsWith('Input.') && element.type !== 'Input.ApiLookup' && element.id &&
      !cardListTracker.insideACardList() && !apiLookupTracker.insideApiLookup()) {
      summaryFields.push({ id: element.id, title: messageTitle(element.title), ask: askFor(element) })
    }

    let indent = INDENT

    for (let i = 0; i < depth; i++) {
      indent += ONE_TAB
    }

    const builder = builders[element.type] || pluginBuilder(element.type)
    if (builder) {
      try {
        let lines = builder.conversionFunction(element, options, idx)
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
          template += `<q-btn ${loop} ${key} ${onClick} :label="launch.title" color="brand" unelevated no-caps class="q-mb-sm q-mr-sm" />`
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

    if (element.type === 'TaskListItem') {
      depth++
      const { parts } = builders.TaskListItem.conversionFunction
      // The link is everything up to and including the first ActionSet (e.g. a plain title shown
      // instead of the link when it can't be followed). Anything after is hint text under it.
      const items = element.items || []
      const firstActionSet = items.findIndex(item => item.type === 'ActionSet')
      const linkEnd = firstActionSet === -1 ? 1 : firstActionSet + 1
      const link = items.slice(0, linkEnd)
      const hints = items.slice(linkEnd)

      template += parts.link
      link.forEach(parseElement)
      template += '</div>'

      if (Array.isArray(element.status) && element.status.length > 0) {
        template += parts.status
        options.TaskListStatus = true
        element.status.forEach(parseElement)
        options.TaskListStatus = false
        template += '</div>'
      }

      if (hints.length > 0) {
        template += parts.hint
        hints.forEach(parseElement)
        template += '</div>'
      }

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

    if (element.type === 'Input.ApiLookup') {
      depth++
      if (element.parametersCard) {
        depth++
        template += '<div>'
        element.parametersCard.body.forEach(parseElement)

        const getDataPath = element => {
          const dataPath = ['data']

          if (cardListTracker.insideACardList()) dataPath.push(cardListTracker.getCurrentCardList())

          dataPath.push(element.id)
          return dataPath.join('.')
        }

        const dataPath = getDataPath(element)

        template += '<div class="row q-mt-md q-mx-sm">'
        template += '<div class="col">'
        if (element.actionSet) {
          const { actions, justifyContent = 'space-between' } = element.actionSet
          if (actions && Array.isArray(actions)) {
            if (justifyContent) template += '<div class="row justify-between">' // todo: justify depend on justifyContent
            actions.forEach(parseElement)
            if (justifyContent) template += '</div>'
          }
        }
        template += '</div>'
        template += '<div class="col-auto">'
        template += `<q-btn label="${element.buttonText || 'Go'}" unelevated no-caps class="q-mb-sm q-mr-sm" color="brand" :loading="${dataPath}.loading" @click="${hostRequest({ type: 'fetch', from: 'Input.ApiLookup', id: element.id, endpoint: element.endpoint, ctxPaths: element.ctxPaths })}" />`
        template += '</div></div></div>'

        depth--
      }

      if (element.resultsCard) {
        template += `<div id="inputApiLookup${element.id}">`
        element.resultsCard.body.forEach(parseElement)
        template += '</div>'
      }

      const el = cloneDeep(element)
      el.type = 'EndInput.ApiLookup'
      parseElement(el)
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
    if (summaryFields.length > 0) template += errorSummary.problemCount(summaryFields)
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
