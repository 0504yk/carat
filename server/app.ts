import express from 'express';
import type { Express, Request, Response, NextFunction } from 'express';
import { DEFAULT_PORTFOLIO } from '../src/data/defaultPortfolio.ts';
import {
  clearFailedLogins,
  createSessionToken,
  getClientKey,
  isPasscodeConfigured,
  isRateLimited,
  isSessionSecretPersistent,
  recordFailedLogin,
  requireAdmin,
  revokeSessionToken,
  verifyPasscode
} from './auth.ts';
import {
  getStorageStatus,
  readPortfolio,
  readUploadedImage,
  saveUploadedImage,
  StorageConfigError,
  writePortfolio
} from './store.ts';
import {
  detectImageFormat,
  isValidId,
  MAX_UPLOAD_BYTES,
  SAFE_UPLOAD_NAME_RE,
  sanitizeInsightItem,
  sanitizePortfolioPayload,
  sanitizeProjectItem,
  sanitizeWorkItem
} from './validation.ts';

function handleStorageError(res: Response, err: unknown, fallbackMessage: string): void {
  if (err instanceof StorageConfigError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  res.status(500).json({ error: fallbackMessage });
}

export function createApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Simple public health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Uploaded image serving (Vercel rewrite & local dev)
  app.get('/uploads/:filename', async (req: Request, res: Response) => {
    const filename = req.params.filename;
    if (typeof filename !== 'string' || !SAFE_UPLOAD_NAME_RE.test(filename)) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    try {
      const file = await readUploadedImage(filename);
      if (!file) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.setHeader('Content-Type', file.mime);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Content-Disposition', 'inline');
      res.send(file.buffer);
    } catch {
      res.status(500).json({ error: '이미지 조회 중 오류가 발생했습니다.' });
    }
  });

  // Public read endpoints
  app.get('/api/portfolio', async (_req: Request, res: Response) => {
    const data = await readPortfolio();
    res.json(data);
  });

  app.get('/api/projects', async (_req: Request, res: Response) => {
    const data = await readPortfolio();
    res.json(data.projects);
  });

  app.get('/api/works', async (_req: Request, res: Response) => {
    const data = await readPortfolio();
    res.json(data.works);
  });

  app.get('/api/insights', async (_req: Request, res: Response) => {
    const data = await readPortfolio();
    res.json(data.insights);
  });

  // Admin auth endpoints (stateless HMAC-SHA256 bearer token)
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const clientKey = getClientKey(req);
    if (isRateLimited(clientKey)) {
      res.status(429).json({ error: '로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const check = verifyPasscode(passcode);
    if (!check.ok) {
      if (check.reason === 'missing_env') {
        res.status(503).json({
          error:
            '서버 환경변수 ADMIN_PASSCODE가 설정되지 않았습니다. Vercel 프로젝트의 Settings → Environment Variables에 설정한 뒤 다시 배포해 주세요.'
        });
        return;
      }
      recordFailedLogin(clientKey);
      res.status(401).json({ error: '비밀번호가 올바르지 않습니다.' });
      return;
    }

    clearFailedLogins(clientKey);
    const { token, expiresAt } = createSessionToken();
    res.json({ token, expiresAt });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      revokeSessionToken(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/verify', requireAdmin, (_req: Request, res: Response) => {
    res.json({ authenticated: true });
  });

  app.get('/api/admin/status', requireAdmin, (_req: Request, res: Response) => {
    res.json({
      ...getStorageStatus(),
      passcodeConfigured: isPasscodeConfigured(),
      sessionSecretPersistent: isSessionSecretPersistent()
    });
  });

  // Full portfolio save & reset
  app.put('/api/admin/portfolio', requireAdmin, async (req: Request, res: Response) => {
    const sanitized = sanitizePortfolioPayload(req.body);
    if (!sanitized) {
      res.status(400).json({ error: '유효하지 않은 포트폴리오 데이터 형식입니다.' });
      return;
    }
    try {
      await writePortfolio(sanitized);
      res.json(sanitized);
    } catch (err) {
      handleStorageError(res, err, '데이터 저장 중 오류가 발생했습니다.');
    }
  });

  app.post('/api/admin/reset', requireAdmin, async (_req: Request, res: Response) => {
    try {
      await writePortfolio(DEFAULT_PORTFOLIO);
      res.json(DEFAULT_PORTFOLIO);
    } catch (err) {
      handleStorageError(res, err, '초기 데이터 복원 중 오류가 발생했습니다.');
    }
  });

  // Individual CRUD: Projects
  app.post('/api/admin/projects', requireAdmin, async (req: Request, res: Response) => {
    const item = sanitizeProjectItem(req.body, `proj-${Date.now()}`);
    if (!item) {
      res.status(400).json({ error: '유효하지 않은 프로젝트 데이터입니다.' });
      return;
    }
    try {
      const data = await readPortfolio();
      if (data.projects.some((p) => p.id === item.id)) {
        res.status(409).json({ error: '이미 존재하는 프로젝트 ID입니다.' });
        return;
      }
      data.projects.push(item);
      data.updatedAt = new Date().toISOString().slice(0, 10);
      await writePortfolio(data);
      res.status(201).json(item);
    } catch (err) {
      handleStorageError(res, err, '프로젝트 등록 중 오류가 발생했습니다.');
    }
  });

  app.put('/api/admin/projects/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!isValidId(id)) {
      res.status(400).json({ error: '잘못된 프로젝트 ID입니다.' });
      return;
    }
    const item = sanitizeProjectItem(req.body, id);
    if (!item || item.id !== id) {
      res.status(400).json({ error: '유효하지 않은 프로젝트 데이터입니다.' });
      return;
    }
    try {
      const data = await readPortfolio();
      const idx = data.projects.findIndex((p) => p.id === id);
      if (idx === -1) {
        res.status(404).json({ error: '프로젝트를 찾을 수 없습니다.' });
        return;
      }
      data.projects[idx] = item;
      data.updatedAt = new Date().toISOString().slice(0, 10);
      await writePortfolio(data);
      res.json(item);
    } catch (err) {
      handleStorageError(res, err, '프로젝트 수정 중 오류가 발생했습니다.');
    }
  });

  app.delete('/api/admin/projects/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!isValidId(id)) {
      res.status(400).json({ error: '잘못된 프로젝트 ID입니다.' });
      return;
    }
    try {
      const data = await readPortfolio();
      const next = data.projects.filter((p) => p.id !== id);
      if (next.length === data.projects.length) {
        res.status(404).json({ error: '프로젝트를 찾을 수 없습니다.' });
        return;
      }
      data.projects = next;
      data.updatedAt = new Date().toISOString().slice(0, 10);
      await writePortfolio(data);
      res.json({ ok: true, id });
    } catch (err) {
      handleStorageError(res, err, '프로젝트 삭제 중 오류가 발생했습니다.');
    }
  });

  // Individual CRUD: Works
  app.post('/api/admin/works', requireAdmin, async (req: Request, res: Response) => {
    const item = sanitizeWorkItem(req.body, `work-${Date.now()}`);
    if (!item) {
      res.status(400).json({ error: '유효하지 않은 작업물 데이터입니다.' });
      return;
    }
    try {
      const data = await readPortfolio();
      if (data.works.some((w) => w.id === item.id)) {
        res.status(409).json({ error: '이미 존재하는 작업물 ID입니다.' });
        return;
      }
      data.works.unshift(item);
      data.updatedAt = new Date().toISOString().slice(0, 10);
      await writePortfolio(data);
      res.status(201).json(item);
    } catch (err) {
      handleStorageError(res, err, '작업물 등록 중 오류가 발생했습니다.');
    }
  });

  app.put('/api/admin/works/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!isValidId(id)) {
      res.status(400).json({ error: '잘못된 작업물 ID입니다.' });
      return;
    }
    const item = sanitizeWorkItem(req.body, id);
    if (!item || item.id !== id) {
      res.status(400).json({ error: '유효하지 않은 작업물 데이터입니다.' });
      return;
    }
    try {
      const data = await readPortfolio();
      const idx = data.works.findIndex((w) => w.id === id);
      if (idx === -1) {
        res.status(404).json({ error: '작업물을 찾을 수 없습니다.' });
        return;
      }
      data.works[idx] = item;
      data.updatedAt = new Date().toISOString().slice(0, 10);
      await writePortfolio(data);
      res.json(item);
    } catch (err) {
      handleStorageError(res, err, '작업물 수정 중 오류가 발생했습니다.');
    }
  });

  app.delete('/api/admin/works/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!isValidId(id)) {
      res.status(400).json({ error: '잘못된 작업물 ID입니다.' });
      return;
    }
    try {
      const data = await readPortfolio();
      const next = data.works.filter((w) => w.id !== id);
      if (next.length === data.works.length) {
        res.status(404).json({ error: '작업물을 찾을 수 없습니다.' });
        return;
      }
      data.works = next;
      data.updatedAt = new Date().toISOString().slice(0, 10);
      await writePortfolio(data);
      res.json({ ok: true, id });
    } catch (err) {
      handleStorageError(res, err, '작업물 삭제 중 오류가 발생했습니다.');
    }
  });

  // Individual CRUD: Insights
  app.post('/api/admin/insights', requireAdmin, async (req: Request, res: Response) => {
    const item = sanitizeInsightItem(req.body, `ins-${Date.now()}`);
    if (!item) {
      res.status(400).json({ error: '유효하지 않은 인사이트 데이터입니다.' });
      return;
    }
    try {
      const data = await readPortfolio();
      if (data.insights.some((i) => i.id === item.id)) {
        res.status(409).json({ error: '이미 존재하는 인사이트 ID입니다.' });
        return;
      }
      data.insights.unshift(item);
      data.updatedAt = new Date().toISOString().slice(0, 10);
      await writePortfolio(data);
      res.status(201).json(item);
    } catch (err) {
      handleStorageError(res, err, '인사이트 등록 중 오류가 발생했습니다.');
    }
  });

  app.put('/api/admin/insights/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!isValidId(id)) {
      res.status(400).json({ error: '잘못된 인사이트 ID입니다.' });
      return;
    }
    const item = sanitizeInsightItem(req.body, id);
    if (!item || item.id !== id) {
      res.status(400).json({ error: '유효하지 않은 인사이트 데이터입니다.' });
      return;
    }
    try {
      const data = await readPortfolio();
      const idx = data.insights.findIndex((i) => i.id === id);
      if (idx === -1) {
        res.status(404).json({ error: '인사이트를 찾을 수 없습니다.' });
        return;
      }
      data.insights[idx] = item;
      data.updatedAt = new Date().toISOString().slice(0, 10);
      await writePortfolio(data);
      res.json(item);
    } catch (err) {
      handleStorageError(res, err, '인사이트 수정 중 오류가 발생했습니다.');
    }
  });

  app.delete('/api/admin/insights/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!isValidId(id)) {
      res.status(400).json({ error: '잘못된 인사이트 ID입니다.' });
      return;
    }
    try {
      const data = await readPortfolio();
      const next = data.insights.filter((i) => i.id !== id);
      if (next.length === data.insights.length) {
        res.status(404).json({ error: '인사이트를 찾을 수 없습니다.' });
        return;
      }
      data.insights = next;
      data.updatedAt = new Date().toISOString().slice(0, 10);
      await writePortfolio(data);
      res.json({ ok: true, id });
    } catch (err) {
      handleStorageError(res, err, '인사이트 삭제 중 오류가 발생했습니다.');
    }
  });

  // Image upload endpoint (Vercel Blob / Upstash Redis / local disk)
  app.post(
    '/api/admin/upload',
    requireAdmin,
    express.json({ limit: '15mb' }),
    async (req: Request, res: Response) => {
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
        const saved = await saveUploadedImage(buffer, format.ext, format.mime);
        res.status(201).json({
          url: saved.url,
          size: buffer.length,
          mime: format.mime,
          storage: saved.storage
        });
      } catch (err) {
        handleStorageError(res, err, '이미지 저장 중 오류가 발생했습니다.');
      }
    }
  );

  // Explicit JSON 404 for unknown /api routes (never return HTML for API requests)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: '요청한 API 경로를 찾을 수 없습니다.' });
  });

  // Explicit JSON error handler for malformed JSON or oversized bodies
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) => {
    if (!err) {
      next();
      return;
    }
    if (err.type === 'entity.too.large') {
      res.status(413).json({ error: '요청 데이터 크기가 허용 범위를 초과했습니다.' });
      return;
    }
    if (err.type === 'entity.parse.failed') {
      res.status(400).json({ error: '잘못된 JSON 요청 형식입니다.' });
      return;
    }
    next(err);
  });

  return app;
}
