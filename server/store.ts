import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_PORTFOLIO } from '../src/data/defaultPortfolio.ts';
import type { PortfolioData } from '../src/types/portfolio.ts';
import { MAX_REDIS_IMAGE_BYTES, mimeFromExt } from './validation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'portfolio.json');
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');

const REDIS_PORTFOLIO_KEY = 'itsme:portfolio:data';
const REDIS_IMAGE_PREFIX = 'itsme:portfolio:image:';

export class StorageConfigError extends Error {
  status: number;
  constructor(message: string, status = 503) {
    super(message);
    this.status = status;
  }
}

interface RedisConfig {
  url: string;
  token: string;
}

function getRedisConfig(): RedisConfig | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '').trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

function getBlobToken(): string | null {
  const token = (process.env.BLOB_READ_WRITE_TOKEN || '').trim();
  return token || null;
}

function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL);
}

export interface StorageStatus {
  environment: 'vercel' | 'local';
  database: 'upstash-redis' | 'local-file' | 'unconfigured';
  imageStorage: 'vercel-blob' | 'upstash-redis' | 'local-file' | 'unconfigured';
}

export function getStorageStatus(): StorageStatus {
  const hasRedis = Boolean(getRedisConfig());
  const hasBlob = Boolean(getBlobToken());
  const isVercel = isVercelRuntime();

  return {
    environment: isVercel ? 'vercel' : 'local',
    database: hasRedis ? 'upstash-redis' : isVercel ? 'unconfigured' : 'local-file',
    imageStorage: hasBlob
      ? 'vercel-blob'
      : hasRedis
      ? 'upstash-redis'
      : isVercel
      ? 'unconfigured'
      : 'local-file'
  };
}

function ensureLocalDirs(): void {
  if (!DATA_FILE.startsWith(DATA_DIR + path.sep) || !UPLOAD_DIR.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid local storage path.');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

async function redisCommand(config: RedisConfig, args: string[]): Promise<unknown> {
  const res = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(args)
  });
  if (!res.ok) {
    throw new Error(`Redis REST error: ${res.status}`);
  }
  const payload = (await res.json()) as { result?: unknown; error?: string };
  if (payload.error) {
    throw new Error(payload.error);
  }
  return payload.result;
}

export async function readPortfolio(): Promise<PortfolioData> {
  const redis = getRedisConfig();
  if (redis) {
    try {
      const raw = await redisCommand(redis, ['GET', REDIS_PORTFOLIO_KEY]);
      if (typeof raw === 'string' && raw.length > 0) {
        const parsed = JSON.parse(raw) as PortfolioData;
        if (
          parsed &&
          parsed.profile &&
          Array.isArray(parsed.projects) &&
          Array.isArray(parsed.works) &&
          Array.isArray(parsed.insights)
        ) {
          return parsed;
        }
      }
      // Seed initial default data into Redis once on first read.
      await redisCommand(redis, ['SET', REDIS_PORTFOLIO_KEY, JSON.stringify(DEFAULT_PORTFOLIO)]);
      return DEFAULT_PORTFOLIO;
    } catch {
      return DEFAULT_PORTFOLIO;
    }
  }

  if (isVercelRuntime()) {
    return DEFAULT_PORTFOLIO;
  }

  try {
    ensureLocalDirs();
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_PORTFOLIO, null, 2), 'utf8');
      return DEFAULT_PORTFOLIO;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PortfolioData;
    if (
      !parsed ||
      !parsed.profile ||
      !Array.isArray(parsed.projects) ||
      !Array.isArray(parsed.works) ||
      !Array.isArray(parsed.insights)
    ) {
      return DEFAULT_PORTFOLIO;
    }
    return parsed;
  } catch {
    return DEFAULT_PORTFOLIO;
  }
}

export async function writePortfolio(data: PortfolioData): Promise<void> {
  const redis = getRedisConfig();
  if (redis) {
    await redisCommand(redis, ['SET', REDIS_PORTFOLIO_KEY, JSON.stringify(data)]);
    return;
  }

  if (isVercelRuntime()) {
    throw new StorageConfigError(
      '영구 데이터베이스가 연결되지 않았습니다. Vercel 프로젝트의 Storage에서 Upstash Redis(KV)를 연결하고 UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN(또는 KV_REST_API_URL / KV_REST_API_TOKEN) 환경변수를 설정해 주세요.'
    );
  }

  ensureLocalDirs();
  const tempFile = path.resolve(DATA_DIR, `portfolio.${process.pid}.${Date.now()}.tmp`);
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temporary file path.');
  }
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempFile, DATA_FILE);
}

export async function saveUploadedImage(
  buffer: Buffer,
  ext: 'jpg' | 'png' | 'gif' | 'webp',
  mime: string
): Promise<{ url: string; storage: 'vercel-blob' | 'upstash-redis' | 'local-file' }> {
  const filename = `${crypto.randomUUID()}.${ext}`;

  // 1. Vercel Blob (recommended permanent media storage on Vercel)
  const blobToken = getBlobToken();
  if (blobToken) {
    const res = await fetch(`https://blob.vercel-storage.com/uploads/${filename}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${blobToken}`,
        'Content-Type': mime,
        'x-api-version': '7',
        'x-add-random-suffix': '0',
        'x-content-type': mime
      },
      body: new Uint8Array(buffer)
    });
    if (!res.ok) {
      throw new Error(`Blob upload failed: ${res.status}`);
    }
    const payload = (await res.json()) as { url?: string };
    if (!payload.url) {
      throw new Error('Blob upload response missing URL');
    }
    return { url: payload.url, storage: 'vercel-blob' };
  }

  // 2. Upstash Redis fallback for smaller images when Blob isn't configured
  const redis = getRedisConfig();
  if (redis) {
    if (buffer.length > MAX_REDIS_IMAGE_BYTES) {
      throw new StorageConfigError(
        '대용량 이미지(3.5MB 초과) 업로드를 위해 Vercel Blob(BLOB_READ_WRITE_TOKEN)을 연결하거나 이미지 크기를 줄여 주세요.',
        413
      );
    }
    const record = JSON.stringify({ mime, base64: buffer.toString('base64') });
    await redisCommand(redis, ['SET', `${REDIS_IMAGE_PREFIX}${filename}`, record]);
    return { url: `/uploads/${filename}`, storage: 'upstash-redis' };
  }

  if (isVercelRuntime()) {
    throw new StorageConfigError(
      '이미지 저장소가 연결되지 않았습니다. Vercel Blob(BLOB_READ_WRITE_TOKEN) 또는 Upstash Redis를 연결해 주세요.'
    );
  }

  // 3. Local filesystem (dev / AI Studio preview)
  ensureLocalDirs();
  const destination = path.resolve(UPLOAD_DIR, filename);
  if (!destination.startsWith(UPLOAD_DIR + path.sep)) {
    throw new Error('Invalid upload path.');
  }
  fs.writeFileSync(destination, buffer);
  return { url: `/uploads/${filename}`, storage: 'local-file' };
}

export async function readUploadedImage(
  filename: string
): Promise<{ buffer: Buffer; mime: string } | null> {
  // 1. Check Upstash Redis if configured
  const redis = getRedisConfig();
  if (redis) {
    try {
      const raw = await redisCommand(redis, ['GET', `${REDIS_IMAGE_PREFIX}${filename}`]);
      if (typeof raw === 'string' && raw.length > 0) {
        const parsed = JSON.parse(raw) as { mime?: string; base64?: string };
        if (typeof parsed.base64 === 'string') {
          return {
            buffer: Buffer.from(parsed.base64, 'base64'),
            mime: typeof parsed.mime === 'string' ? parsed.mime : mimeFromExt(filename)
          };
        }
      }
    } catch {
      // Fall through to local disk check if running outside Vercel
    }
  }

  // 2. Check local disk when not on Vercel
  if (!isVercelRuntime()) {
    ensureLocalDirs();
    const targetPath = path.resolve(UPLOAD_DIR, filename);
    if (targetPath.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(targetPath)) {
      return {
        buffer: fs.readFileSync(targetPath),
        mime: mimeFromExt(filename)
      };
    }
  }

  return null;
}
