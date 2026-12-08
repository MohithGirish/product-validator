// Test helper: draws a clean EAN-13 barcode as a PNG, so tests can scan a real
// barcode image without keeping a photo in the repo. `digits` must be 13 digits
// (the last one is used as written; this helper does not compute it).

const sharp = require('sharp');

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const R = L.map((code) => [...code].map((bit) => (bit === '0' ? '1' : '0')).join(''));
const G = R.map((code) => [...code].reverse().join(''));
// Which of L/G encodes each of the six left digits, chosen by the first digit.
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

async function ean13Png(digits) {
  const parity = PARITY[Number(digits[0])];
  const left = [...digits.slice(1, 7)].map((d, i) => (parity[i] === 'L' ? L : G)[Number(d)]).join('');
  const right = [...digits.slice(7)].map((d) => R[Number(d)]).join('');
  const bits = `101${left}01010${right}101`;

  const unit = 4;
  const quiet = 10;
  const bars = [...bits]
    .map((bit, i) => (bit === '1' ? `<rect x="${(quiet + i) * unit}" y="0" width="${unit}" height="200" fill="black"/>` : ''))
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${(bits.length + 2 * quiet) * unit}" height="200">`
    + `<rect width="100%" height="100%" fill="white"/>${bars}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

module.exports = { ean13Png };
