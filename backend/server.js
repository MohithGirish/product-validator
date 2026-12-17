// Express API server (port 3001 by default, PORT to change).
// Handles sign-in, user management, product CRUD and the four OCR endpoints.
// Each OCR request goes to Gemini first and falls back to local OCR only when
// Gemini is unavailable (network error, timeout, or a 5xx outage such as
// "503 high demand"); any other Gemini error is returned to the caller. OCR
// routes are rate-limited to 20 requests/minute per IP and accept images up to
// 4 MB. Also stores validation history.
// Every /api route except login and health needs a session token
// (Authorization: Bearer <token>, from /api/auth/login); user management,
// product changes and clearing history are admin-only. In production it also
// serves the built frontend from ../frontend/dist.

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });

// Suppress noisy Tesseract C++ stderr lines that can't be silenced via the JS logger.
const TESSERACT_NOISE = /Image too small to scale|Line cannot be recognized|Could not initialize tesseract|Estimating resolution|Empty page|Warning.*Tesseract/i;
const _stderrWrite = process.stderr.write.bind(process.stderr);
process.stderr.write = (chunk, ...args) => {
  const text = typeof chunk === 'string' ? chunk : chunk.toString();
  if (TESSERACT_NOISE.test(text)) return true;
  return _stderrWrite(chunk, ...args);
};

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const {
  initializeDatabase,
  getProducts,
  getProductsByBarcode,
  createProduct,
  updateProduct,
  deleteProduct,
  getUsers,
  findUserByCredentials,
  createUser,
  deleteUser,
  createSession,
  findUserBySession,
  deleteSession,
  addHistoryRecord,
  getHistory,
  getHistoryImage,
  clearHistory,
} = require('./db');
const geminiOcr = require('./geminiOcr');
const localOcr = require('./localOcr');

const app = express();
const PORT = process.env.PORT || 3001;

// In production the frontend is served from this same Express process (same origin),
// so CORS headers are only needed for local development.
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : true,
}));
// Default 100 KB JSON limit everywhere except POST /api/history, which carries
// two downscaled photos and parses its own body (8 MB) after the session check.
const parseJson = express.json();
const parseHistoryJson = express.json({ limit: '8mb' });
app.use((req, res, next) => (
  req.method === 'POST' && req.path === '/api/history' ? next() : parseJson(req, res, next)
));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });

// Simple in-memory rate limiter for OCR endpoints (max 20 req/min per IP).
const ocrRateLimitMap = new Map();
const OCR_WINDOW_MS = 60_000;
const OCR_MAX_REQUESTS = 20;

function ocrRateLimit(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress;
  const now = Date.now();
  const entry = ocrRateLimitMap.get(ip);
  if (!entry || now - entry.windowStart > OCR_WINDOW_MS) {
    ocrRateLimitMap.set(ip, { windowStart: now, count: 1 });
    return next();
  }
  if (entry.count >= OCR_MAX_REQUESTS) {
    return res.status(429).json({ error: 'Too many OCR requests. Please wait a minute.' });
  }
  entry.count++;
  next();
}

// ── Sessions ───────────────────────────────────────────────────────────────

function bearerToken(req) {
  const match = /^Bearer (.+)$/.exec(req.get('Authorization') || '');
  return match ? match[1] : null;
}

// Attaches the signed-in user as req.user, or answers 401.
async function requireAuth(req, res, next) {
  try {
    const user = await findUserBySession(bearerToken(req));
    if (!user) return res.status(401).json({ error: 'Please sign in again.' });
    req.user = user;
    next();
  } catch (err) {
    console.error('auth error:', err.message);
    res.status(500).json({ error: 'Could not check your sign-in.' });
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Only administrators can do this.' });
  next();
}

const adminOnly = [requireAuth, requireAdmin];

// ── OCR routing: Gemini first, local fallback ──────────────────────────────

const NETWORK_ERROR = /timed out|timeout|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET|failed to fetch|getaddrinfo|socket hang up/i;

function isNetworkError(err) {
  return NETWORK_ERROR.test(err.message || String(err));
}

// Always try Gemini. Only fall back to local when Gemini is unavailable: network
// down, DNS failure, timeout, or a Google-side outage such as "503 high demand"
// (geminiOcr.js has already retried that once). Every other error — bad key,
// quota, retired model — surfaces to the caller so it gets noticed and fixed.
async function withGeminiFallback(geminiCall, localCall, label) {
  if (geminiOcr.isAvailable()) {
    try {
      const result = await geminiCall();
      console.log(`[OCR] ${label}: Gemini OK`);
      return { result, engine: 'gemini' };
    } catch (err) {
      if (!isNetworkError(err) && !geminiOcr.isOutage(err)) throw err;
      console.warn(`[OCR] ${label}: Gemini unavailable — switching to local OCR`);
    }
  }

  const result = await localCall();
  console.log(`[OCR] ${label}: local OCR OK`);
  return { result, engine: 'local' };
}

// The text shown to the user when an OCR route fails. Google's 429 body is a ~2 KB
// JSON dump, so it becomes a short message; the routes log the full text before this.
function ocrErrorMessage(err) {
  if (geminiOcr.isDailyQuotaExceeded(err)) {
    // Retrying cannot help until the daily quota resets, so don't suggest it.
    return 'OCR error: the Gemini daily request limit has been reached, so scans will keep failing until it resets. '
      + 'Ask the administrator to check the Gemini quota, billing or GEMINI_MODEL setting.';
  }
  if (geminiOcr.isQuotaExceeded(err)) {
    // A 429 that doesn't name the daily limit is the per-minute one (or unclear), which clears on its own.
    return 'OCR error: the Gemini request limit was reached (a per-minute rate limit or the daily quota). '
      + 'Try again in a minute. If it keeps failing, ask the administrator to check the Gemini quota, billing or GEMINI_MODEL setting.';
  }
  return `OCR error: ${err.message}`;
}

// ── Auth endpoint ──────────────────────────────────────────────────────────

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }
  try {
    const user = await findUserByCredentials(username, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }
    // findUserByCredentials never returns the password field.
    res.json({ user, token: await createSession(user.id) });
  } catch (err) {
    console.error('login error:', err.message);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => res.json(req.user));

app.post('/api/auth/logout', requireAuth, async (req, res) => {
  try {
    await deleteSession(bearerToken(req));
    res.status(204).send();
  } catch (err) {
    console.error('logout error:', err.message);
    res.status(500).json({ error: 'Sign-out failed.' });
  }
});

// ── User management (admin) ─────────────────────────────────────────────────

app.get('/api/users', adminOnly, async (_req, res) => {
  try {
    res.json(await getUsers());
  } catch (err) {
    console.error('get-users error:', err.message);
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
});

app.post('/api/users', adminOnly, async (req, res) => {
  try {
    const created = await createUser(req.body || {});
    res.status(201).json(created);
  } catch (err) {
    console.error('create-user error:', err.message);
    const status = /required|already exists|at least/.test(err.message) ? 400 : 500;
    res.status(status).json({ error: err.message || 'Failed to create user.' });
  }
});

app.delete('/api/users/:id', adminOnly, async (req, res) => {
  try {
    const result = await deleteUser(req.params.id);
    if (!result.ok) {
      if (result.reason === 'not_found') return res.status(404).json({ error: 'User not found.' });
      if (result.reason === 'protected_admin') return res.status(400).json({ error: 'The original administrator account cannot be removed.' });
      if (result.reason === 'last_admin') return res.status(400).json({ error: 'Cannot remove the last administrator.' });
      if (result.reason === 'last_staff') return res.status(400).json({ error: 'At least one staff user must remain.' });
      return res.status(400).json({ error: 'Could not remove user.' });
    }
    res.status(204).send();
  } catch (err) {
    console.error('delete-user error:', err.message);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
});

// ── Product endpoints ──────────────────────────────────────────────────────

app.get('/api/products', requireAuth, async (_req, res) => {
  try {
    res.json(await getProducts());
  } catch (err) {
    console.error('get-products error:', err.message);
    res.status(500).json({ error: 'Failed to fetch products.' });
  }
});

app.get('/api/products/barcode/:barcode', requireAuth, async (req, res) => {
  try {
    res.json(await getProductsByBarcode(req.params.barcode));
  } catch (err) {
    console.error('get-products-by-barcode error:', err.message);
    res.status(500).json({ error: 'Failed to fetch products by barcode.' });
  }
});

app.post('/api/products', adminOnly, async (req, res) => {
  try {
    const created = await createProduct(req.body || {});
    res.status(201).json(created);
  } catch (err) {
    console.error('create-product error:', err.message);
    const status = err.message.includes('required') || err.message.includes('valid') ? 400 : 500;
    res.status(status).json({ error: err.message || 'Failed to create product.' });
  }
});

app.put('/api/products/:id', adminOnly, async (req, res) => {
  try {
    const updated = await updateProduct(req.params.id, req.body || {});
    if (!updated) return res.status(404).json({ error: 'Product not found.' });
    res.json(updated);
  } catch (err) {
    console.error('update-product error:', err.message);
    const status = err.message.includes('required') || err.message.includes('valid') ? 400 : 500;
    res.status(status).json({ error: err.message || 'Failed to update product.' });
  }
});

app.delete('/api/products/:id', adminOnly, async (req, res) => {
  try {
    const deleted = await deleteProduct(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Product not found.' });
    res.status(204).send();
  } catch (err) {
    console.error('delete-product error:', err.message);
    res.status(500).json({ error: 'Failed to delete product.' });
  }
});

// ── Validation history ─────────────────────────────────────────────────────
// Staff see and open only their own records; admins see everyone's.

app.get('/api/history', requireAuth, async (req, res) => {
  try {
    res.json(await getHistory(req.user.role === 'admin' ? null : req.user.id));
  } catch (err) {
    console.error('get-history error:', err.message);
    res.status(500).json({ error: 'Failed to fetch history.' });
  }
});

app.get('/api/history/:id/images/:which', requireAuth, async (req, res) => {
  try {
    const owner = req.user.role === 'admin' ? null : req.user.id;
    const dataUrl = await getHistoryImage(req.params.id, req.params.which, owner);
    if (!dataUrl) return res.status(404).json({ error: 'Image not found.' });
    res.json({ dataUrl });
  } catch (err) {
    console.error('get-history-image error:', err.message);
    res.status(500).json({ error: 'Failed to fetch image.' });
  }
});

app.post('/api/history', requireAuth, parseHistoryJson, async (req, res) => {
  const body = req.body || {};
  // A record always belongs to the signed-in user. The one exception: an admin
  // uploading a device's old on-device history keeps each record's author.
  const owner = req.user.role === 'admin' && typeof body.userId === 'string' && body.userId
    ? body.userId
    : req.user.id;
  try {
    const saved = await addHistoryRecord(owner, body);
    if (!saved) return res.status(409).json({ error: 'A different record already uses this id.' });
    res.status(201).json(saved);
  } catch (err) {
    console.error('add-history error:', err.message);
    const status = /valid id/.test(err.message) ? 400 : 500;
    res.status(status).json({ error: status === 400 ? err.message : 'Failed to save history.' });
  }
});

app.delete('/api/history', adminOnly, async (_req, res) => {
  try {
    await clearHistory();
    res.status(204).send();
  } catch (err) {
    console.error('clear-history error:', err.message);
    res.status(500).json({ error: 'Failed to clear history.' });
  }
});

app.get('/api/health', (_req, res) =>
  res.json({ ok: true, gemini: geminiOcr.isAvailable() ? 'configured' : 'not configured' })
);

// ── OCR endpoints ──────────────────────────────────────────────────────────

app.post('/api/extract-product', requireAuth, ocrRateLimit, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided.' });
  try {
    const { result, engine } = await withGeminiFallback(
      () => geminiOcr.extractProductInfo(req.file.buffer, req.file.mimetype),
      () => localOcr.extractProductInfoFromBuffer(req.file.buffer, req.file.mimetype),
      'extract-product'
    );
    res.json({ barcode: result.barcode || '', productName: result.productName || '', engine });
  } catch (err) {
    console.error('extract-product error:', err.message);
    res.status(500).json({ error: ocrErrorMessage(err) });
  }
});

app.post('/api/extract-batch', requireAuth, ocrRateLimit, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided.' });
  const batchFormat = req.body.batchFormat || '';
  try {
    const { result, engine } = await withGeminiFallback(
      () => geminiOcr.extractBatchInfo(req.file.buffer, req.file.mimetype, batchFormat),
      () => localOcr.extractBatchExtractionFromBuffer(req.file.buffer, req.file.mimetype, batchFormat),
      'extract-batch'
    );
    res.json({
      batchCode: result.batchCode || '',
      productionDate: result.productionDate || '',
      expiryDate: result.expiryDate || '',
      price: result.price || '',
      batchInfoText: result.batchInfoText || '',
      engine,
    });
  } catch (err) {
    console.error('extract-batch error:', err.message);
    res.status(500).json({ error: ocrErrorMessage(err) });
  }
});

app.post('/api/extract-batch-format', requireAuth, ocrRateLimit, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided.' });
  try {
    const { result, engine } = await withGeminiFallback(
      () => geminiOcr.extractBatchFormat(req.file.buffer, req.file.mimetype),
      () => localOcr.extractBatchFormatFromBuffer(req.file.buffer, req.file.mimetype),
      'extract-batch-format'
    );
    res.json({
      batchInfoText: result.batchInfoText || '',
      batchFormat: result.batchFormat || '',
      mrp: result.mrp === null || result.mrp === undefined ? null : Number(result.mrp),
      productionDate: result.productionDate || null,
      expiryDate: result.expiryDate || null,
      engine,
    });
  } catch (err) {
    console.error('extract-batch-format error:', err.message);
    res.status(500).json({ error: ocrErrorMessage(err) });
  }
});

app.post('/api/analyze-image', requireAuth, ocrRateLimit, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided.' });
  const prompt = req.body.prompt || '';
  try {
    const { result, engine } = await withGeminiFallback(
      () => geminiOcr.analyzeImage(req.file.buffer, req.file.mimetype, prompt),
      () => localOcr.analyzeImageFromBuffer(req.file.buffer, req.file.mimetype, prompt),
      'analyze-image'
    );
    res.json({ result, engine });
  } catch (err) {
    console.error('analyze-image error:', err.message);
    res.status(500).json({ error: ocrErrorMessage(err) });
  }
});

// ── Serve frontend static files ────────────────────────────────────────────

const FRONTEND_DIST = path.join(__dirname, '../frontend/dist');
app.use(express.static(FRONTEND_DIST));
app.get(/^(?!\/api).*$/, (_req, res) => res.sendFile(path.join(FRONTEND_DIST, 'index.html')));

// ── Start ──────────────────────────────────────────────────────────────────

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      const geminiStatus = geminiOcr.isAvailable()
        ? 'Gemini OCR (primary) + Local OCR (fallback)'
        : 'Local OCR only (set GEMINI_API_KEY in .env.local to enable Gemini)';
      console.log(`Backend running on http://localhost:${PORT}`);
      console.log(`OCR mode: ${geminiStatus}`);
    });
  })
  .catch((err) => {
    console.error('Database initialization failed:', err.message);
    process.exit(1);
  });
