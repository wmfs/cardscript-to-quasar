// One spacing scale for every component (sc-34748).
// Cardscript spacing names map to the spacing tokens signed off in sc-35033.
// The host app sets --space-* and a space-{side}-{step} class for each step,
// e.g. space-py-2 (padding top and bottom) or space-mt-4 (margin top).
// Sides: pa, py, px, ma, my, mx, mt.
const SPACING = {
  none: 0,
  small: 1, // 4px
  default: 2, // 8px
  medium: 4, // 16px
  padding: 4, // 16px, on all sides
  large: 6, // 24px
  extraLarge: 8 // 32px
}

// Used when a card doesn't set spacing, or sets a name that isn't on the scale
const DEFAULT_SPACING = 'default'

function spaceStep (name) {
  return name in SPACING ? SPACING[name] : SPACING[DEFAULT_SPACING]
}

function spaceClass (side, name) {
  return `space-${side}-${spaceStep(name)}`
}

module.exports = { SPACING, DEFAULT_SPACING, spaceStep, spaceClass }
