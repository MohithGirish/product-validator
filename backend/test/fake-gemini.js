// Test preload (node --require): replaces the Gemini SDK so every generateContent
// call fails with the message in FAKE_GEMINI_ERROR. Lets a test start the real
// server and check how it reacts to Gemini errors without any network call.

const path = require('node:path');

const failure = process.env.FAKE_GEMINI_ERROR || 'fake Gemini failure';
const sdkPath = require.resolve('@google/generative-ai', { paths: [path.resolve(__dirname, '..')] });

class FakeGoogleGenerativeAI {
  getGenerativeModel() {
    return { generateContent: async () => { throw new Error(failure); } };
  }
}

require.cache[sdkPath] = { id: sdkPath, filename: sdkPath, loaded: true, exports: { GoogleGenerativeAI: FakeGoogleGenerativeAI } };
