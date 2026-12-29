// The copied panel starts here: account 2's color first, then the panel itself.
const os = require('os');
const path = require('path');
const { prepareAccountTwo } = require('./accounts');
const { applyColor, currentColor, savedColor } = require('./colors');

const dir = path.join(__dirname, '..');
const accountDir = prepareAccountTwo(os.homedir());
try {
  // A newly built panel is blue again: put the chosen color back.
  const saved = savedColor(accountDir);
  if (saved && saved !== currentColor(dir)) applyColor(dir, saved);
} catch (err) {
  console.warn('Claude 2: could not restore the color:', err.message);
}

const panel = require('../start.js');

module.exports = {
  activate(context) {
    try {
      require('./color-view').registerColorView(context, dir, accountDir);
    } catch (err) {
      console.warn('Claude 2: the Color section is not available:', err.message);
    }
    return panel.activate(context);
  },
  deactivate: () => panel.deactivate?.(),
};
