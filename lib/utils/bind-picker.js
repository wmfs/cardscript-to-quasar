// Binds a q-date or q-time to a saved date.
//
// The pickers only read a value that matches their mask exactly. Saved dates and $TODAY defaults have
// milliseconds, so given as they are the picker opens empty, and what it saves loses the rest of the
// value: a new time lands on today, and a new date at midnight (sc-35502). formatDate, from the host
// app, gives the value in the mask's format and in local time.

const MASK = 'YYYY-MM-DDTHH:mm:ssZ'

// also: more to run when a value is picked, after it's saved. val is the value
module.exports = function (picker, dataPath, also) {
  return picker
    .addAttribute('mask', MASK)
    .addAttribute(':model-value', `formatDate(${dataPath}, '${MASK}') || null`)
    .addAttribute('@update:model-value', `val => (${dataPath} = val${also ? `, ${also}` : ''})`)
}
