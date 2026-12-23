const { isQuietTime } = require("./scheduler");
function deliveryOptions(config, now = Date.now()) {
  return {
    native: !!config.native,
    window: !!config.visual,
    flash: !!config.flash,
    volume:
      config.sound && !isQuietTime(now, config.session) ? config.volume : 0,
  };
}
module.exports = { deliveryOptions };
