// Preload that holds back every font file a Node HTTP server sends, so a check
// that reads text sizes before its fonts have loaded fails every time instead
// of now and then. FONT_DELAY sets the milliseconds (default 300).
//
//   node --import ./scripts/slow-fonts.mjs scripts/check-styles.mjs
import http from 'node:http';

const delay = Number(process.env.FONT_DELAY ?? 300);
const emit = http.Server.prototype.emit;
http.Server.prototype.emit = function (type, ...args) {
  if (type === 'request' && /\.woff2?$/.test(args[0].url)) {
    setTimeout(() => emit.call(this, type, ...args), delay);
    return true;
  }
  return emit.call(this, type, ...args);
};
