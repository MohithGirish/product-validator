// Tests for how geminiOcr.js reacts to Gemini errors: a temporary outage (5xx)
// is retried once, anything else is not. The Gemini SDK is replaced by a fake,
// so no network call is made. Run with `npm test` in backend/.

const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

process.env.GEMINI_API_KEY = 'test-key'; // set before geminiOcr.js reads it

const OVERLOADED = '[GoogleGenerativeAI Error]: Error fetching from https://example.test/models/m:generateContent: [503 Service Unavailable] This model is currently experiencing high demand.';
const BAD_REQUEST = '[GoogleGenerativeAI Error]: Error fetching from https://example.test/models/m:generateContent: [400 Bad Request] Invalid argument.';
const PRODUCT_JSON = '{"barcode": "8901725015886", "productName": "Peanut Butter"}';

let replies; // what each successive generateContent call does: an Error to throw or text to return
let calls;

class FakeGoogleGenerativeAI {
  getGenerativeModel() {
    return {
      generateContent: async () => {
        calls += 1;
        const reply = replies.shift();
        if (reply instanceof Error) throw reply;
        return { response: { text: () => reply } };
      },
    };
  }
}

const sdkPath = require.resolve('@google/generative-ai');
require.cache[sdkPath] = { id: sdkPath, filename: sdkPath, loaded: true, exports: { GoogleGenerativeAI: FakeGoogleGenerativeAI } };
const geminiOcr = require('../geminiOcr');

const scan = () => geminiOcr.extractProductInfo(Buffer.from('not-a-real-image'), 'image/jpeg');

beforeEach(() => { calls = 0; });

test('a 503 is retried once and the second answer is used', async () => {
  replies = [new Error(OVERLOADED), PRODUCT_JSON];

  const result = await scan();

  assert.deepEqual(result, { barcode: '8901725015886', productName: 'Peanut Butter' });
  assert.equal(calls, 2);
});

test('a 503 that lasts is thrown after one retry', async () => {
  replies = [new Error(OVERLOADED), new Error(OVERLOADED), PRODUCT_JSON];

  await assert.rejects(scan, /503 Service Unavailable/);
  assert.equal(calls, 2);
});

test('an error that is not a temporary outage is not retried', async () => {
  replies = [new Error(BAD_REQUEST), PRODUCT_JSON];

  await assert.rejects(scan, /400 Bad Request/);
  assert.equal(calls, 1);
});
