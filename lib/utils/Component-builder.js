const { defaults } = require('lodash')
const cardListTracker = require('./card-list-tracker')
const apiLookupTracker = require('./api-lookup-tracker')

class TagNode {
  constructor (name, options) {
    this.options = defaults(options || {}, { includeClosingTag: true, isSelfClosingTag: false })
    this.name = name
    this.tagContent = null
    this.attributes = []
    this.childTags = []
  }

  content (tagContent) {
    if (tagContent !== undefined) {
      this.tagContent = tagContent
    }
    return this
  }

  // Adding an attribute the tag already has never makes a second one: a duplicate attribute stops Vue
  // compiling the template and the whole card renders blank (sc-35119). class and style are combined;
  // anything else is replaced.
  addAttribute (name, value) {
    if (value === undefined) return this
    const attribute = value === null ? name : `${name}="${value}"`
    const i = this.attributes.findIndex(a => a === name || a.startsWith(`${name}="`))
    if (i === -1) {
      this.attributes.push(attribute)
    } else if ((name === 'class' || name === 'style') && value !== null && this.attributes[i] !== name) {
      const existing = this.attributes[i].slice(name.length + 2, -1)
      const joined = name === 'class' ? `${existing} ${value}` : `${existing.replace(/;\s*$/, '')}; ${value}`
      this.attributes[i] = `${name}="${joined}"`
    } else {
      this.attributes[i] = attribute
    }
    return this
  }

  getDataPath () {
    let dataPath = 'data'

    /*
      TODO: refactor!

      nested example:

      internals.currentCardListData.cardList1
      internals.currentCardListData.cardList1.inputApiLookup1
      internals.currentCardListData.cardList1.inputApiLookup1.cardList2
      internals.currentCardListData.inputApiLookup1
    */

    if (cardListTracker.insideACardList()) {
      dataPath = `internals.currentCardListData.${cardListTracker.getCurrentCardList()}`
      // todo: inside ApiLookup
    } else if (apiLookupTracker.insideApiLookup()) {
      dataPath = `data.${apiLookupTracker.getCurrentApiLookup()}.params`
    }

    return dataPath
  }

  bindToModel (element, modifier) {
    const attributeName = modifier ? `v-model.${modifier}` : 'v-model'
    const dataPath = `${this.getDataPath(element)}.${element.id}`
    this.addAttribute(attributeName, dataPath)
    return this
  }

  addChildTag (tagName, options) {
    const tagNode = new TagNode(tagName, options)
    this.childTags.push(tagNode)
    return tagNode
  }

  // Template another builder has already compiled, e.g. a Chip beside an input's label
  addRaw (template) {
    this.childTags.push({ raw: template })
    return this
  }
}

module.exports = class ComponentBuilder {
  constructor (element, options) {
    this.rootTags = []
    if (element) this.showWhen = element.showWhen
    if (options) this.disableShowWhen = options.disableShowWhen || false
  }

  addTag (tagName, options) {
    const tagNode = new TagNode(tagName, options)
    this.rootTags.push(tagNode)
    return tagNode
  }

  compile () {
    let template = ''

    if (this.showWhen && !this.disableShowWhen) template += `<template v-if="${this.showWhen}">`

    function processTagArray (rootTags) {
      rootTags.forEach(tag => {
        if (tag.raw !== undefined) {
          template += tag.raw
          return
        }

        let line = `<${tag.name}${tag.attributes.length > 0 ? ` ${tag.attributes.join(' ')}` : ''}`

        if (tag.options.isSelfClosingTag) {
          line += '/>'
          template += line
          return
        } else {
          line += '>'
        }

        if (tag.tagContent !== null) {
          line += tag.tagContent
        }

        template += line

        processTagArray(tag.childTags)

        if (tag.options.includeClosingTag) {
          template += `</${tag.name}>`
        }
      })
    }

    processTagArray(this.rootTags)

    if (this.showWhen && !this.disableShowWhen) template += '</template>'

    return template
  }
}
