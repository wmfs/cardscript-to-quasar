const ComponentBuilder = require('./../utils/Component-builder')
const { hostRequest } = require('./../utils/host-request')
const applySpacing = require('./../utils/apply-spacing')
const applySeparator = require('./../utils/apply-separator')
const { applyFormField, applyInputAttributes, applyFieldsetAttributes, fieldIds, askFor } = require('./../utils/apply-form-field')
const applyTooltip = require('./../utils/apply-tooltip')
const applyComponentId = require('./../utils/apply-component-id')
const { inspect } = require('./../utils/local-util')
const { colour, COLOUR_NAMES } = require('./../utils/color-reference')
const { templateString } = require('./../utils/title-expression')

// Option colours, looked up in the template
const CHOICE_COLOURS = Object.fromEntries(COLOUR_NAMES.map(name => [name, colour(name)]))

const NONE = { title: 'None of these', value: 'NONE', divider: 'or' }

const showWhen = prop => `${prop} ? parseTemplate(\`{{ \${${prop}} }}\`, { data }) === 'true' : true`

module.exports = function (definition, options) {
  const {
    // inset,
    isMultiSelect,
    style, // compact, expanded
    spacing,
    separator,
    title,
    subtitle,
    tooltip,
    icon,
    hideSelectAllPrompt,
    id
  } = definition

  let selectionType

  if (isMultiSelect) {
    if (style === 'compact') {
      selectionType = 'Select'
    } else {
      selectionType = 'Checkbox'
    }
  } else {
    if (style === 'expanded') {
      selectionType = 'Radio'
    } else {
      selectionType = 'Select'
    }
  }

  const isGroup = selectionType !== 'Select'
  const extraHints = isMultiSelect && !hideSelectAllPrompt ? ['Select all that apply.'] : []
  const followUps = (options && options.followUps) || []

  const builder = new ComponentBuilder(definition)
  // Radios and checkboxes have no single input to label: they're a fieldset, and the title is its legend
  const div = builder.addTag(isGroup ? 'fieldset' : 'div')

  applyComponentId(div, id)

  applyFormField({
    source: div,
    id,
    title,
    icon,
    tooltip,
    tag: definition.tag,
    subtitle,
    labelFor: !isGroup,
    legend: isGroup,
    ask: askFor(definition),
    extraHints
  })

  applySpacing({ spacing, source: div })
  applySeparator({ separator, source: div })

  if (isGroup) {
    applyFieldsetAttributes(div, { id, subtitle, extraHints })
    radioOrCheckbox(div, definition, selectionType, followUps)
  } else {
    select(div, definition)
    // Below the dropdown, not in its form-group: the red bar is for the question in error
    for (const followUp of followUps) reveal(builder.addTag('div'), followUp)
  }

  return builder.compile()
}

// The "None of these" option, or null. Only for multi-select: a radio is already one or the other
function noneOption ({ isMultiSelect, noneOption }) {
  if (!isMultiSelect || !noneOption) return null
  return { ...NONE, ...noneOption }
}

// JavaScript that's safe inside a double-quoted attribute
function literal (value) {
  return (typeof value === 'string' ? templateString(value) : JSON.stringify(value)).replace(/"/g, '&quot;')
}

// The options as an expression, with "None of these" at the end
function optionsExpression (list, definition) {
  const none = noneOption(definition)
  if (!none) return list
  const { title, value, divider } = none
  return `[...(${list} || []), { label: ${literal(title)}, value: ${literal(value)}, divider: ${literal(divider)} }]`
}

// A follow-up input, shown under its choice. It has the follow-up's showWhen as well, or a hidden
// follow-up would leave an empty line
function reveal (div, { showWhen, template }, choice) {
  const conditions = [choice, showWhen].filter(c => c).map(c => `(${c})`)
  if (conditions.length) div.addAttribute('v-if', conditions.join(' && '))
  div.addAttribute('class', 'choice-reveal').addRaw(template)
}

function bindChoices (element, definition) {
  const {
    id,
    onChangeResetDataPaths: resetDataPaths,
    onSelectionEndpoint: endpoint,
    choicesPath = ''
  } = definition

  const dataPath = element.getDataPath() + '.' + id

  const select = val => `action('ChoiceSelection', { ${val}, choicesPath: '${choicesPath}', dataPath: '${dataPath}', resetDataPaths: ${Array.isArray(resetDataPaths) && resetDataPaths.length > 0 ? inspect(resetDataPaths) : null} })`
  const fetch = endpoint ? `, ${hostRequest({ type: 'fetch', from: definition.type, endpoint })}` : ''

  const none = noneOption(definition)
  if (!none) {
    element.bindToModel(definition)
    element.addAttribute('@update:model-value', `val => (${select('val')}${fetch})`)
    return
  }

  // Quasar adds the newest choice to the end. If that's "None of these" it replaces the others,
  // otherwise it goes
  const value = literal(none.value)
  const picked = `Array.isArray(val) && val.length > 1 && val.includes(${value}) ? (val[val.length - 1] === ${value} ? [${value}] : val.filter(v => v !== ${value})) : val`
  element
    .addAttribute(':model-value', dataPath)
    .addAttribute('@update:model-value', `val => (${dataPath} = ${picked}, ${select(`val: ${dataPath}`)}${fetch})`)
}

function select (div, definition) {
  const {
    id,
    clearable,
    filter,
    isMultiSelect,
    choicesPath
  } = definition

  const select = div.addChildTag('q-select')

  bindChoices(select, definition)

  select
    .addAttribute(':emit-value', true)
    .addAttribute(':map-options', true)
    .addAttribute('option-value', 'value')
    .addAttribute(':option-label', choicesPath ? 'opt => opt.title || opt.label' : 'opt => opt.label')
    .addAttribute(':dense', true)

  const pathToOptions = choicesPath || `lists.${id}`
  select.addAttribute(':options', optionsExpression(`Array.isArray(${pathToOptions}) ? ${pathToOptions}.filter(filterDisabledOptions) : []`, definition))

  if (clearable) {
    select.addAttribute('clearable', null)
  }

  if (filter) {
    select
      .addAttribute('@filter', `(value, update) => action('FilterChoiceSetFn', { id: '${id}', choicesPath: '${definition.choicesPath || ''}', value, update })`)
      .addAttribute('use-input', null)
  }

  const selectTemplate = select
    .addChildTag('template')
    .addAttribute('v-slot:option', 'props')

  const selectItem = selectTemplate
    .addChildTag('q-item')
    .addAttribute('@click', 'props.itemProps.onClick')
    .addAttribute('@mousemove', 'props.setOptionIndex(props.index)')
    .addAttribute('clickable', null)
    .addAttribute(':active', 'props.itemProps.active')
    .addAttribute(':manualFocus', 'props.itemProps.manualFocus')
    .addAttribute(':focused', 'props.itemProps.focused')
    // .addAttribute('v-if', showWhen('props.opt.disable'))
    .addAttribute(':dense', 'props.itemProps.dense')
    .addAttribute(':dark', 'props.itemProps.dark')

  selectItem
    .addChildTag('q-item-section')
    .addChildTag('q-item-label')
    .content(choicesPath ? '{{ props.opt.title || props.opt.label }}' : '{{ props.opt.label }}')

  if (isMultiSelect) {
    select.addAttribute('multiple', null)
    select.addAttribute('counter', null)
    // todo: selectionMax -> max-values="2" hint="Max 2 selections"

    selectItem
      .addChildTag('q-item-section')
      .addAttribute('side', null)

      .addChildTag('q-checkbox')
      .addAttribute(':model-value', 'props.selected')
      .addAttribute('@update:model-value', 'props.toggleOption(props.opt)')
  }

  applyInputAttributes(select, { id, subtitle: definition.subtitle })
}

function radioOrCheckbox (fieldset, definition, selectionType, followUps) {
  const {
    id,
    keepSelectedColor,
    choicesPath
  } = definition

  // Each radio and checkbox is named and described by its own text
  const optionId = `'${fieldIds(id).inputId}-option-' + idx`

  const optDiv = fieldset
    .addChildTag('div')
    .addAttribute('class', 'choice-group')
    .addChildTag('div')
    .addAttribute('v-for', `(opt, idx) in ${optionsExpression(choicesPath || `lists.${id}`, definition)}`)
    .addAttribute(':key', 'idx')

  // A line of its own above the choice, e.g. "or"
  optDiv
    .addChildTag('div')
    .addAttribute('v-if', `opt.divider && (${showWhen('opt.disable')})`)
    .addAttribute('class', 'choice-divider')
    .content('{{ opt.divider }}')

  const optTag = selectionType === 'Checkbox' ? 'q-checkbox' : 'q-radio'

  // A plain label, not a q-item: that's a button to screen readers, and a second Tab stop
  const item = optDiv
    .addChildTag('label')
    .addAttribute('class', 'choice-option')
    .addAttribute('v-if', showWhen('opt.disable'))

  const opt = item
    .addChildTag(optTag)
    .addAttribute(':val', 'opt.value')
    // Selected controls are brand blue unless the option sets a colour (sc-35033)
    .addAttribute(':color', `${inspect(CHOICE_COLOURS)}[opt.color] || 'brand'`)
    .addAttribute(':aria-labelledby', optionId)
    .addAttribute(':aria-describedby', `opt.subtitle || opt.sublabel ? ${optionId} + '-hint' : undefined`)

  bindChoices(opt, definition)

  if (keepSelectedColor) {
    opt.addAttribute('keep-color', null)
  }

  const text = item
    .addChildTag('div')
    .addAttribute('class', 'choice-option__text')

  text
    .addChildTag('span')
    .addAttribute(':id', optionId)
    .content(choicesPath ? '{{ opt.title || opt.label }}' : '{{ opt.label }}')

  const tooltipIcon = text
    .addChildTag('q-icon')
    .addAttribute('v-if', 'typeof opt.tooltip === \'string\'')
    .addAttribute('name', 'info')
    .addAttribute('size', 'sm')
    .addAttribute('class', 'q-ml-sm text-body')

  applyTooltip({ source: tooltipIcon, tooltip: '{{ opt.tooltip }}', icon: false })

  // The choice's hint: one line, or a list with a line each. sublabel is for options from data
  text
    .addChildTag('div')
    .addAttribute('v-if', 'opt.subtitle || opt.sublabel')
    .addAttribute(':id', `${optionId} + '-hint'`)
    .addAttribute('class', 'form-hint')
    .addChildTag('div')
    .addAttribute('v-for', '(line, lineIdx) in [].concat(opt.subtitle || opt.sublabel)')
    .addAttribute(':key', 'lineIdx')
    .content('{{ line }}')

  // Outside the choice's label, so clicking in a follow-up doesn't select the choice
  for (const followUp of followUps) {
    reveal(optDiv.addChildTag('div'), followUp, `opt.value === ${literal(followUp.value)}`)
  }
}
