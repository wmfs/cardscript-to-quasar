const { spaceClass } = require('./spacing-scale')

// spacing: space above and below the element, from the spacing scale.
// padding: space inside the element, on all sides. none: no space.
// Unset: the default step.
module.exports = function ({ spacing, source, classes = [] }) {
  if (spacing === 'padding') {
    classes.push(spaceClass('pa', spacing))
  } else if (spacing !== 'none') {
    classes.push(spaceClass('py', spacing))
  }
  if (source && classes.length > 0) {
    source.addAttribute('class', classes.join(' '))
  }
}
