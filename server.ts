import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { DEFAULT_PORTFOLIO } from './src/data/defaultPortfolio.ts';
import type { PortfolioData } from './src/types/portfolio.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'portfolio.json');
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB per image
const SAFE_UPLOAD_NAME_RE = /^[a-f0-9-]{36}\.(jpg|png|gif|webp)$/;

// Default salted scrypt digest for the requested initial passcode when ADMIN_PASSCODE is unset.
// Set ADMIN_PASSCODE in environment secrets to override this value.
const DEFAULT_PASSCODE_SALT = '9ffe421728c9b99d3f4ff8a89fc2c22c';
const DEFAULT_PASSCODE_HASH = '7894690ddcca385588ccbc2b53a37b14e8e52e3b7a80d8235c568743d9e6d00a';

const SESSION_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours
const LOGIN_WINDOW_MS = 1000 * 60 * 10; // 10 minutes
const MAX_LOGIN_ATTEMPTS = 10;

interface SessionRecord {
  expiresAt: number;
}

const activeSessions = new Map<string, SessionRecord>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function ensureDataDirectory(): void {
  if (!DATA_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data file path.');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!UPLOAD_DIR.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid upload directory path.');
  }
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

function detectImageFormat(buf: Buffer): { ext: 'jpg' | 'png' | 'gif' | 'webp'; mime: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // GIF: GIF8
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return { ext: 'gif', mime: 'image/gif' };
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

function mimeFromExt(filename: string): string {
  if (filename.endsWith('.jpg')) return 'image/jpeg';
  if (filename.endsWith('.png')) return 'image/png';
  if (filename.endsWith('.gif')) return 'image/gif';
  return 'image/webp';
}

function readPortfolio(): PortfolioData {
  try {
    ensureDataDirectory();
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_PORTFOLIO, null, 2), 'utf8');
      return DEFAULT_PORTFOLIO;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PortfolioData;
    if (!parsed || !parsed.profile || !Array.isArray(parsed.projects) || !Array.isArray(parsed.works)) {
      return DEFAULT_PORTFOLIO;
    }
    return parsed;
  } catch {
    return DEFAULT_PORTFOLIO;
  }
}

function writePortfolio(data: PortfolioData): void {
  ensureDataDirectory();
  const tempFile = path.resolve(DATA_DIR, `portfolio.${process.pid}.${Date.now()}.tmp`);
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temporary file path.');
  }
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempFile, DATA_FILE);
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPasscode(candidate: string): boolean {
  if (typeof candidate !== 'string' || candidate.length === 0 || candidate.length > 128) {
    return false;
  }
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    const hashCandidate = crypto.createHash('sha256').update(candidate).digest('hex');
    const hashEnv = crypto.createHash('sha256').update(envPasscode).digest('hex');
    return safeEqualHex(hashCandidate, hashEnv);
  }
  const derived = crypto.scryptSync(candidate, DEFAULT_PASSCODE_SALT, 32).toString('hex');
  return safeEqualHex(derived, DEFAULT_PASSCODE_HASH);
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function isSafeUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed === '') return true;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizePortfolioPayload(input: unknown): PortfolioData | null {
  if (!input || typeof input !== 'object') return null;
  const candidate = input as Partial<PortfolioData>;

  if (
    !candidate.profile ||
    typeof candidate.profile !== 'object' ||
    !Array.isArray(candidate.projects) ||
    !Array.isArray(candidate.works) ||
    !Array.isArray(candidate.insights)
  ) {
    return null;
  }

  if (!isSafeUrl(candidate.profile.heroImageUrl)) {
    return null;
  }

  for (const project of candidate.projects) {
    if (!project || typeof project.name !== 'string' || !isSafeUrl(project.imageUrl)) {
      return null;
    }
    if (project.imageUrls !== undefined) {
      if (!Array.isArray(project.imageUrls) || project.imageUrls.length > 30) {
        return null;
      }
      if (!project.imageUrls.every((url) => isSafeUrl(url))) {
        return null;
      }
    }
  }

  for (const work of candidate.works) {
    if (!work || typeof work.title !== 'string' || !isSafeUrl(work.imageUrl)) {
      return null;
    }
    if (work.imageUrls !== undefined) {
      if (!Array.isArray(work.imageUrls) || work.imageUrls.length > 30) {
        return null;
      }
      if (!work.imageUrls.every((url) => isSafeUrl(url))) {
        return null;
      }
    }
  }

  for (const insight of candidate.insights) {
    if (!insight || typeof insight.title !== 'string' || !Array.isArray(insight.body)) {
      return null;
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  return {
    ...(candidate as PortfolioData),
    updatedAt: today
  };
}

function cleanupExpiredSessions(): void {
  const now = Date.now();
  for (const [token, record] of activeSessions.entries()) {
    if (record.expiresAt <= now) {
      activeSessions.delete(token);
    }
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  cleanupExpiredSessions();
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '관리자 인증이 필요합니다.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const session = activeSessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    res.status(401).json({ error: '세션이 만료되었습니다. 다시 로그인해 주세요.' });
    return;
  }
  session.expiresAt = Date.now() + SESSION_TTL_MS;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public uploaded image serving with strict filename allowlist and path confinement
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = req.params.filename;
    if (typeof filename !== 'string' || !SAFE_UPLOAD_NAME_RE.test(filename)) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    const targetPath = path.resolve(UPLOAD_DIR, filename);
    if (!targetPath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.setHeader('Content-Type', mimeFromExt(filename));
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Content-Disposition', 'inline');
    res.sendFile(targetPath);
  });

  // Public read endpoint
  app.get('/api/portfolio', (_req: Request, res: Response) => {
    const data = readPortfolio();
    res.json(data);
  });

  // Admin authentication endpoint
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const clientKey = getClientKey(req);
    const now = Date.now();
    const record = loginAttempts.get(clientKey);
    if (record && record.resetAt > now && record.count >= MAX_LOGIN_ATTEMPTS) {
      res.status(429).json({ error: '로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!verifyPasscode(passcode)) {
      const nextRecord =
        record && record.resetAt > now
          ? { count: record.count + 1, resetAt: record.resetAt }
          : { count: 1, resetAt: now + LOGIN_WINDOW_MS };
      loginAttempts.set(clientKey, nextRecord);
      res.status(401).json({ error: '비밀번호가 올바르지 않습니다.' });
      return;
    }

    loginAttempts.delete(clientKey);
    cleanupExpiredSessions();
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = now + SESSION_TTL_MS;
    activeSessions.set(token, { expiresAt });
    res.json({ token, expiresAt });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      activeSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/verify', requireAdmin, (_req: Request, res: Response) => {
    res.json({ authenticated: true });
  });

  app.put('/api/admin/portfolio', requireAdmin, (req: Request, res: Response) => {
    const sanitized = sanitizePortfolioPayload(req.body);
    if (!sanitized) {
      res.status(400).json({ error: '유효하지 않은 포트폴리오 데이터 형식입니다.' });
      return;
    }
    try {
      writePortfolio(sanitized);
      res.json(sanitized);
    } catch {
      res.status(500).json({ error: '데이터 저장 중 오류가 발생했습니다.' });
    }
  });

  app.post('/api/admin/reset', requireAdmin, (_req: Request, res: Response) => {
    try {
      writePortfolio(DEFAULT_PORTFOLIO);
      res.json(DEFAULT_PORTFOLIO);
    } catch {
      res.status(500).json({ error: '초기 데이터 복원 중 오류가 발생했습니다.' });
    }
  });

  // Authenticated single/multi image upload endpoint (scoped 15mb JSON limit)
  app.post(
    '/api/admin/upload',
    requireAdmin,
    express.json({ limit: '15mb' }),
    (req: Request, res: Response) => {
      const rawBase64 = typeof req.body?.data === 'string' ? req.body.data.trim() : '';
      if (!rawBase64) {
        res.status(400).json({ error: '업로드할 이미지 데이터가 비어 있습니다.' });
        return;
      }

      const cleaned = rawBase64.includes(',') ? rawBase64.split(',').pop() || '' : rawBase64;
      let buffer: Buffer;
      try {
        buffer = Buffer.from(cleaned, 'base64');
      } catch {
        res.status(400).json({ error: '이미지 인코딩을 해석할 수 없습니다.' });
        return;
      }

      if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
        res.status(413).json({ error: '이미지 한 장당 최대 8MB까지 업로드할 수 있습니다.' });
        return;
      }

      const format = detectImageFormat(buffer);
      if (!format) {
        res.status(415).json({ error: 'JPG, PNG, GIF, WebP 형식의 이미지 파일만 업로드할 수 있습니다.' });
        return;
      }

      try {
        ensureDataDirectory();
        const filename = `${crypto.randomUUID()}.${format.ext}`;
        const destination = path.resolve(UPLOAD_DIR, filename);
        if (!destination.startsWith(UPLOAD_DIR + path.sep)) {
          res.status(400).json({ error: '잘못된 저장 경로입니다.' });
          return;
        }
        fs.writeFileSync(destination, buffer);
        res.status(201).json({ url: `/uploads/${filename}`, size: buffer.length, mime: format.mime });
      } catch {
        res.status(500).json({ error: '이미지 저장 중 오류가 발생했습니다.' });
      }
    }
  );

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
