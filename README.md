# cardscript-to-quasar

[![Tymly Cardscript](https://img.shields.io/badge/tymly-cardscript-blue.svg)](https://tymly.io/)
[![CircleCI](https://circleci.com/gh/wmfs/cardscript-to-quasar.svg?style=svg)](https://circleci.com/gh/wmfs/cardscript-to-quasar)
[![npm (scoped)](https://img.shields.io/npm/v/@wmfs/cardscript-to-quasar.svg)](https://www.npmjs.com/package/@wmfs/cardscript-to-quasar)
[![codecov](https://codecov.io/gh/wmfs/cardscript-to-quasar/branch/master/graph/badge.svg)](https://codecov.io/gh/wmfs/cardscript-to-quasar)
[![CodeFactor](https://www.codefactor.io/repository/github/wmfs/cardscript-to-quasar/badge)](https://www.codefactor.io/repository/github/wmfs/cardscript-to-quasar)
[![Dependabot badge](https://img.shields.io/badge/Dependabot-active-brightgreen.svg)](https://dependabot.com/)
[![Commitizen friendly](https://img.shields.io/badge/commitizen-friendly-brightgreen.svg)](http://commitizen.github.io/cz-cli/)
[![JavaScript Style Guide](https://img.shields.io/badge/code_style-standard-brightgreen.svg)](https://standardjs.com)
[![license](https://img.shields.io/github/license/mashape/apistatus.svg)](https://github.com/wmfs/tymly/blob/master/packages/concrete-paths/LICENSE)

> Produces HTML with Quasar-markup from Cardscript JSON

## <a name="install"></a>Install
```bash
$ npm install @wmfs/cardscript-to-quasar --save
```

## <a name="usage"></a>Usage

```javascript
const cardscriptToQuasar = require('@wmfs/cardscript-to-quasar')

const quasarTemplate = cardscriptToQuasar(
  //
  // Some Cardscript:
  //
  {
    "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
    "version": "1.0",
    "type": "AdaptiveCard",
    "body": [
      {
        "type": "TextBlock",
        "text": "Change me!",
        "color": "attention",
        "horizontalAlignment": "center"
      }
    ]
  },
  // Some options:
  {
    "fieldLabelWidth": 12,
    "imageSourceTemplate": "url(statics/${imagePath})"
  }
)

// quasarTemplate:
//   HTML string with Quasar components all configured to best represent the supplied Cardscript.

```

## API

### `cardscriptToQuasar(cardscriptJSON, options)`

## Options

* All options are optional

| Option | Description |
| ------ | ----------- |
| `fieldLabelWidth` | For Cardscript components that will be generated within a [Quasar field component](https://quasar-framework.org/components/field.html), this is the value passed to the `label-width` property, defaults to `12` (e.g. labels will always be above field components, and not rendered to the side). |
| `imageSourceTemplate` | This is a string-template for use by Cardscript components such as [Jumbotron](https://wmfs.github.io/tymly-website/reference/cardscript/elements/jumbotron.html#backgroundimage) to conjure a full reference to an image. Defaults to `url(statics/${imagePath})`. Note `imagePath` here is the value provided in the Cardscript config for the component (e.g. the value of `backgroundImage` in the case of the Jumbotron).|


## Inputs and validation

Every input has the same layout, GOV.UK style: label, hint (`subtitle`), error message, then a bordered input. When a card has inputs, an error summary ("There is a problem") goes at the top, with a link to each field in error.

- **When validation runs:** on submit, and when the user leaves a field they've typed in. A message goes as soon as the answer is valid
- **The summary** shows after a submit that failed validation, and each line goes as its field is put right
- **Placeholders:** avoid them. Put guidance in `subtitle`
- **`width`** on text and number inputs: `postcode`, `10`, `20` or `full` (default)

### Radios and checkboxes

An `Input.ChoiceSet` shown as radios or checkboxes is a fieldset, with its `title` as the legend.

- **Hint for a choice:** `subtitle` on the choice. `divider` puts text such as "or" on its own line above it
- **"None of these":** `noneOption: true` on a multi-select, or `{ title, value, divider }` to change it. Selecting it clears the other choices, and selecting another choice clears it. It saves `["NONE"]`, so it's different from no answer (`[]`)
- **Follow-up questions:** `showUnder` on an input shows it under a choice of a question before it in the same list, or below a dropdown, while that choice is selected. Its answer is cleared on submit if it's hidden, except in a card list, where it's saved with the row. It can't go under "None of these". Add `showWhen` only for another condition: both must be true. If it always needs an answer while it shows, use `required`, not `requiredIf`

```json
{ "type": "Input.ChoiceSet", "id": "reason", "title": "Reason", "style": "expanded", "choices": [{ "title": "Other", "value": "OTHER" }] },
{
  "type": "Input.Text", "id": "reasonOther", "title": "What is the reason?",
  "showUnder": { "id": "reason", "value": "OTHER" }
}
```

A follow-up can have its own follow-ups. Keep to two levels: each one is indented.

### Dates and times

`Input.Date`, `Input.DateTime` and `Input.Time` can be typed or chosen. The same `min` and `max` apply in the picker, when typed and on submit: see "Dates and times" in cardscript-schema's README for what they can be.

- **`style: "picker"`** (default): one box to type in, with a button that opens a calendar, a clock, or one then the other. For recent and future dates
- **`style: "boxes"`** on a date, or a date and time: a fieldset with a box each for day, month and year. For dates people know or copy, such as a date of birth. `autocomplete: "bday"` only if it's the user's own
- A missing part is never guessed. The answer is `null` until it's a real date, and `onSelectionEndpoint` and `onChangeResetDataPaths` wait for one

The host app registers two Vue components for them. Both get `field` (`{ type, min, max, withSeconds }`), `data` (the card's data, for limits from other answers), `label` (the question, to name their buttons), `clearable`, `model-value` (the answer), and `typed` (what the user typed while it isn't a real date). They emit `update:model-value`, `update:typed`, `entered` (a real date was typed or chosen) and `blur` (the user has left it).

| Component | Also gets |
| --------- | --------- |
| `cardscript-date-input` | `for`, `aria-describedby` and `aria-invalid`, for the box |
| `cardscript-date-boxes` | `for` (the id of the first box), `invalid` and `autocomplete` |

`Input.DateRange` uses a third, `cardscript-date-range`. It shows both dates in one field and opens a calendar. It gets `field` (`{ type, startId, endId, min, max, maxDays }`), `data`, `start` and `end` (the answers), `for` (the id of its button), `labelled-by`, `described-by`, `label` and `clearable`. It emits `change` with `{ start, end }` and `blur`. Its error is under the element's own `id`, in `v$.data`.

If the rendered card has a `now` (a date), limits are checked again each time it changes.

### Host app

The host app's component must provide:

| Name | What it is |
| ---- | ---------- |
| `v$` | Vuelidate, with the card's rules under `v$.data` |
| `invalidFields` | Fields that failed the last submit, keyed by id. Empty until then |
| `fieldErrorMessage(id)` | The message for the field's current error |
| `focusField(id)` | Scroll to the field and put focus in it |

and these classes: `form-group`, `form-group--error`, `form-label-row`, `form-label`, `form-hint`, `form-error-message`, `input-width-postcode`, `input-width-10`, `input-width-20`, `visually-hidden`, `choice-group`, `choice-option`, `choice-option__text`, `choice-divider`, `choice-reveal`, `error-summary`, `error-summary__title` and `error-summary__list`. After a failed submit, focus `#cardscript-error-summary`.

## Action buttons

Every action that shows a button takes `style`, `icon` and `tooltip` (see cardscript-schema's README for when to use each style).

| `style` | Quasar button |
| ------- | ------------- |
| `start` (`positive`) | Solid `ok` |
| `primary` | Solid `brand` |
| `secondary` (`standard`) | `outline`, `brand` |
| `quiet` | `flat`, `link` |
| `warning` | Solid `danger` |

- Each button has the classes `action-btn` and `action-btn--<style>`, so the host app can lay out card actions by style (e.g. secondary and quiet buttons as links on phones). A button with its own `color` (not grey) also has `action-btn--coloured`, so the host app can keep that colour
- `color` changes the colour but keeps the style
- `icon` with no `title`: a round icon button, with the `tooltip` as its `aria-label`. Always give one: without it the label is the icon name in words, e.g. "Content copy"
- In an ActionSet `list` or `dropdown`, actions are links or menu items: `icon` and `tooltip` work, and `style: warning` makes the item red. Other styles don't apply
- `tooltip` shows on hover and is given to screen readers as `aria-description`. It never opens a popup, so a tap always presses the button

The host app sets bold text and 4px corners on buttons; round buttons stay round.

## Developing a component

Adding or changing an element touches several packages: see [CONTRIBUTING.md](CONTRIBUTING.md) for the steps, the release order and a checklist.

## <a name="test"></a>Testing

```bash
$ npm test
```

## <a name="license"></a>License
[MIT](https://github.com/wmfs/cardscript/blob/master/LICENSE)
