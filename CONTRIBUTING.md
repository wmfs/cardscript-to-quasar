# Developing a Cardscript component

Adding or changing an element or attribute touches several packages. This guide lists them in order, with a checklist at the end to copy into your story or PR.

Most packages live in `tymly/cardscript/` in the monorepo; each is its own repo and npm package.

## 1. Decide first

- **New element, new attribute, or a change?** Check the component gallery (`cardscript_componentGallery` card) and the attribute reference in `@wmfs/cardscript-attributes`: it may already exist, or be decided against (see its Adaptive Cards decisions)
- **Naming:** follow Adaptive Cards 1.6 where it has the same thing. Spell it `color`
- **No raw code in cards:** use expressions (`showWhen`, `disableWhen`) and named actions, never something like `onClick`
- **Tymly-specific?** (gazetteer, state machines, UK-only content) Make it a plugin instead: see [Plugins](#plugins)

## 2. cardscript-schema

- Add the element's definition to `lib/schema.json`, with a `type` enum and a description
- Every attribute needs a description, allowed values (`enum`) where the builder only accepts some, and a `default` matching the builder's
- Shared attributes (`id`, `title`, `subtitle`, `icon`, `tooltip`, `showWhen`, `showUnder` (inputs), `disableWhen`, `validation`, `onChangeResetDataPaths`, `onSelectionEndpoint`): `$ref` `#/definitions/attribute.<name>`, never a copy
- Add the element to `CardElements` (or `Action` for actions)
- Container: add its child list to `lib/cardscript-collections.json`

Shortcut: `node scripts/sync-schema.js` in cardscript-attributes adds what the builders read, with TODO descriptions (dry run unless `--apply`).

## 3. cardscript-to-quasar (this package)

- Builder in `lib/builders/<Type>.js`, registered in `lib/builders/index.js`
- Use `ComponentBuilder` and the shared helpers in `lib/utils`: `applyElementLayout` (spacing and separator, only when set), `applyComponentId`, `applyTitleLabel`, `applyTooltip`. `showWhen` is handled by `ComponentBuilder`
- Inputs: `applyFormField` (label, hint, error message) and `applyInputAttributes` (border, width, ARIA, validation on blur) from `lib/utils/apply-form-field.js`, instead of `applyTitleLabel`. Don't use Quasar's `error-message`: see [Inputs and validation](README.md#inputs-and-validation)
- `addAttribute` never makes a duplicate: `class` and `style` are combined, anything else replaced
- Container: add it to `CONTAINERS` in `lib/index.js` (end tag and child path)
- Colours, borders and hints: use design tokens, never hex values. `token('colour-border')` from `lib/utils/design-tokens.js` gives `var(--colour-border, #b1b4b6)`; the host app sets the values. Hints use the `form-hint` class
- Spacing: use the spacing scale in `lib/utils/spacing-scale.js`, never Quasar `q-p*-*` or `q-m*-*` classes for `spacing`. `spaceClass('py', 'medium')` gives `space-py-4`; the host app sets a `space-{side}-{step}` class for each step (`pa`, `py`, `px`, `ma`, `my`, `mx`, `mt`). Inline styles use `token('space-3')`
- Tests in `test/`

## 4. Packages keyed by element type

Only where your element needs it. Several of these keep their own list of container types: add a new container to each.

| Package | What it does per type | When to change it |
|---|---|---|
| `cardscript-extract-defaults` | Starting values in the card data | Inputs, and anything that keeps state (selection, open tabs, maps) |
| `cardscript-to-vuelidate` | Validation rules from `validation`, plus built-in ones (Email, TelephoneNumber, Number) | Inputs with built-in rules or several data keys |
| `cardscript-extract-lists` | Choice and list data | ChoiceSet-like elements, tables |
| `cardscript-extract-graphs` | Graph definitions | Graphs, and containers that can hold one |
| `cardscript-vue-sdk` | Internal state for containers (CardList, Stepper, TabSet...) | Containers |
| `cardscript-table-of-contents` | Table of contents from Containers | Rarely |
| `cardscript-post-processor` | Hidden values in submitted data (via `cardscript-collections.json`) | Containers (collections file only) |
| `json-schema-to-cardscript` | Scaffolds cards from model fields | Inputs a model field should map to |

## 5. Host app

- Register any new Vue component the builder outputs
- New action that stays in the card (tabs, selection, card lists): emit an event with `action(...)` and handle it
- Anything that needs the host's backend (opening something, fetching data, uploading): `hostRequest` from `lib/utils/host-request.js`. Never call the backend directly. Add the request to "Host" in cardscript-schema's README

## 6. Backend

- `tymly-cardscript-plugin`, if the server needs to handle the element
- Models, for inputs that store data

## 7. Examples, gallery and docs

- `cardscript-examples` snippet, and `cardscript-doc-generator` snippet
- Gallery demo in cardscript-blueprint (`shared/component-gallery/gallery.js`), then `npm run build-gallery`
- Rebuild the attribute reference: `npm run build -- --apply` in cardscript-attributes

## 8. Changing or removing something

- Count uses first with the cardscript usage scan (`cardscript-usage-scan.js`)
- Change the builder and migrate the cards together, with the cardscript migrate script (`cardscript-migrate.js`, dry run unless `--apply`). No aliases or deprecation layers
- Add a row to "Removed and changed elements" (`lib/removed-and-changed.json` in cardscript-doc-generator)

## 9. Test and release

- `npm test` in each package you changed (lint is part of it)
- CI check: `npm run check` in cardscript-attributes fails if the schema and builders disagree. In cardscript-schema it runs with `--mode schema`, here with `--mode builders`
- Gallery snapshots and accessibility: the frontend `visual-tests` job (see its `tests/visual/README.md`)
- Release order:
  1. cardscript-schema (a new attribute must be in a released schema before a builder reads it)
  2. cardscript-to-quasar and the other packages
  3. cardscript-attributes
  4. tymly-cardscript-sdk
  5. Frontend
  6. Blueprint cards that use it
- Removing an attribute goes the other way: builder first; the nightly schema PR removes it from the schema

## <a name="plugins"></a>Plugins

Tymly-specific elements live in their own package, like `@wmfs/tymly-address-picker` (Input.Address). A plugin owns the element's schema, builder, validation and defaults, so steps 2 to 4 happen in the plugin package:

- `lib/plugin/index.js` exports `{ name, elements: { '<Type>': { schema, builder, defaults, validation } } }` (see the cardscript-schema README)
- The builder gets `helpers` from this package (`ComponentBuilder` and the layout helpers)
- The app calls `registerPlugin` at start-up (frontend `src/boot/tymly.js`) and registers the Vue component
- Check it: `npx -p @wmfs/cardscript-attributes cardscript-check --mode schema --plugin ./lib/plugin`
- Plugin elements can't contain other cardscript elements

## Checklist

```
- [ ] Decided: element / attribute / change; name matches Adaptive Cards; plugin or core
- [ ] cardscript-schema: definition, descriptions, enums, defaults, shared $refs (or plugin schema)
- [ ] cardscript-to-quasar: builder, index.js, helpers, tests (or plugin builder)
- [ ] Defaults / validation / lists / graphs / vue-sdk, if needed
- [ ] Frontend: Vue component or action handler, if needed
- [ ] Backend: plugin handling or models, if needed
- [ ] Examples, doc snippets, gallery demo, rebuilt attribute reference
- [ ] Changed or removed: usage scan, cards migrated, removed-and-changed row
- [ ] npm test in each package, cardscript-check passes, visual tests updated
- [ ] Release order written in the story
```
