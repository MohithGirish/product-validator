// Tests for the offline barcode reading in localOcr.js: the GTIN check digit,
// rejecting barcode guesses that fail it, and reading a clean barcode image.
// No external services are called. Run with `npm test` in backend/.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const { isValidGtin, readBarcodeFromImage, extractProductInfoFromBuffer } = require('../localOcr');
const { ean13Png } = require('./ean13');

const REAL_BARCODE = '8901725015886';

const blankImage = () => sharp({ create: { width: 200, height: 200, channels: 3, background: 'white' } }).png().toBuffer();
const ocrReading = (...lines) => ({ passes: [{ lines, confidence: 90, words: [] }] });

test('a real EAN-13 passes the check-digit test', () => {
  assert.equal(isValidGtin(REAL_BARCODE), true);
  assert.equal(isValidGtin('8901725004675'), true);
});

test('a barcode with one digit misread fails the check-digit test', () => {
  assert.equal(isValidGtin('8901725015887'), false);
});

test('a number of the wrong length is not a barcode', () => {
  assert.equal(isValidGtin('300481111'), false);
});

test('a batch number the text reader mistook for a barcode is ignored', async () => {
  const barcode = await readBarcodeFromImage(await blankImage(), ocrReading('BATCH No.: 17:39 0 4B1111 300481111'));

  assert.equal(barcode, '');
});

test('a barcode printed as text is still found when its check digit is right', async () => {
  const barcode = await readBarcodeFromImage(await blankImage(), ocrReading(`8 901725 015886 batch 300481111`));

  assert.equal(barcode, REAL_BARCODE);
});

// The 8 s limit fails the test if text OCR runs: that path takes about 15 s here.
test('a clear barcode image is read straight from the bars', { timeout: 8000 }, async () => {
  const result = await extractProductInfoFromBuffer(await ean13Png(REAL_BARCODE), 'image/png');

  assert.deepEqual(result, { barcode: REAL_BARCODE, productName: '' });
});
