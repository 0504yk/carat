import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Link2, Star, Trash2, Upload } from 'lucide-react';

interface ImageGalleryUploaderProps {
  label: string;
  images: string[];
  token: string;
  multiple?: boolean;
  helperText?: string;
  onChange: (nextImages: string[]) => void;
  onSessionExpired: () => void;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
const MAX_FILE_BYTES = 8 * 1024 * 1024;

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('파일을 읽지 못했습니다.'));
      }
    };
    reader.onerror = () => reject(new Error('파일을 읽는 중 오류가 발생했습니다.'));
    reader.readAsDataURL(file);
  });
}

export function ImageGalleryUploader({
  label,
  images,
  token,
  multiple = true,
  helperText,
  onChange,
  onSessionExpired
}: ImageGalleryUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [error, setError] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [showUrlField, setShowUrlField] = useState(false);

  const uploadFiles = async (fileList: FileList | File[]) => {
    const rawFiles = Array.from(fileList);
    if (rawFiles.length === 0) return;

    const files = multiple ? rawFiles : [rawFiles[0]];
    setError('');
    setIsUploading(true);

    const uploadedUrls: string[] = [];
    const errors: string[] = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      if (!ALLOWED_TYPES.has(file.type)) {
        errors.push(`${file.name}: JPG, PNG, GIF, WebP 이미지 파일만 가능합니다.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        errors.push(`${file.name}: 8MB 이하의 이미지 파일만 업로드할 수 있습니다.`);
        continue;
      }

      setUploadProgress(`${i + 1} / ${files.length}장 업로드 중...`);
      try {
        const base64Data = await readFileAsBase64(file);
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ data: base64Data })
        });
        if (res.status === 401) {
          onSessionExpired();
          setIsUploading(false);
          setUploadProgress('');
          return;
        }
        let payload: { url?: string; error?: string } | null = null;
        try {
          const text = await res.text();
          payload = text ? (JSON.parse(text) as { url?: string; error?: string }) : null;
        } catch {
          payload = null;
        }
        if (!res.ok || !payload?.url) {
          errors.push(`${file.name}: ${payload?.error || `업로드 실패 (HTTP ${res.status})`}`);
          continue;
        }
        uploadedUrls.push(payload.url);
      } catch {
        errors.push(`${file.name}: 네트워크 오류가 발생했습니다.`);
      }
    }

    setIsUploading(false);
    setUploadProgress('');

    if (uploadedUrls.length > 0) {
      const next = multiple ? [...images, ...uploadedUrls] : [uploadedUrls[0]];
      onChange(next);
    }
    if (errors.length > 0) {
      setError(errors.join(' '));
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      void uploadFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void uploadFiles(e.dataTransfer.files);
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const isSafe =
      (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('http://');
    if (!isSafe) {
      setError('http://, https:// 또는 / 로 시작하는 올바른 이미지 주소를 입력해 주세요.');
      return;
    }
    setError('');
    const next = multiple ? [...images, trimmed] : [trimmed];
    onChange(next);
    setUrlInput('');
    setShowUrlField(false);
  };

  const moveImage = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  };

  const makeCover = (index: number) => {
    if (index === 0) return;
    const next = [...images];
    const [item] = next.splice(index, 1);
    next.unshift(item);
    onChange(next);
  };

  const removeImage = (index: number) => {
    const next = images.filter((_, idx) => idx !== index);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-semibold text-[#574E66]">
          {label}
          {multiple && images.length > 0 && (
            <span className="ml-2 font-normal text-[#5B3E8E] tabular-nums">
              {images.length}장 첨부됨
            </span>
          )}
        </label>
        <button
          type="button"
          onClick={() => setShowUrlField((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] text-[#726882] hover:text-[#5B3E8E] cursor-pointer"
        >
          <Link2 className="w-3 h-3" />
          <span>{showUrlField ? '주소 입력 닫기' : 'URL로 직접 추가'}</span>
        </button>
      </div>

      {/* Drag & drop / file picker zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`border border-dashed p-5 text-center transition-colors ${
          isDragging
            ? 'border-[#5B3E8E] bg-[#EAE4F2]/60'
            : 'border-[#C2B4DA] bg-[#F2EFF7]/40 hover:border-[#5B3E8E]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          multiple={multiple}
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex flex-col items-center gap-2">
          <div className="w-9 h-9 bg-[#FAF9FC] border border-[#DDD6E8] flex items-center justify-center text-[#5B3E8E]">
            {multiple ? <ImagePlus className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
              className="text-xs font-semibold text-[#5B3E8E] hover:text-[#462D72] underline underline-offset-4 cursor-pointer disabled:opacity-50"
            >
              {isUploading
                ? uploadProgress || '업로드 중...'
                : multiple
                ? '내 컴퓨터에서 이미지 여러 장 선택'
                : '내 컴퓨터에서 이미지 선택'}
            </button>
            <p className="text-[11px] text-[#726882]">
              {helperText ||
                '드래그해서 놓거나 클릭해 첨부하세요 (JPG, PNG, WebP, GIF · 장당 최대 8MB)'}
            </p>
          </div>
        </div>
      </div>

      {/* Optional direct URL input */}
      {showUrlField && (
        <div className="flex gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="https://... 또는 /uploads/..."
            className="flex-1 px-3 py-2 text-xs bg-[#FAF9FC] border border-[#DDD6E8] text-[#211A2C] focus:outline-none focus:border-[#5B3E8E]"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="px-4 py-2 text-xs font-medium bg-[#211A2C] text-[#FAF9FC] hover:bg-[#5B3E8E] transition-colors cursor-pointer whitespace-nowrap"
          >
            추가
          </button>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="text-xs text-[#9E2A2B] bg-[#FAF0F0] border border-[#E6C5C5] px-3 py-2"
        >
          {error}
        </p>
      )}

      {/* Attached images preview grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className={`border bg-[#FAF9FC] flex flex-col overflow-hidden ${
                idx === 0 ? 'border-[#5B3E8E]' : 'border-[#DDD6E8]'
              }`}
            >
              <div className="relative aspect-[4/3] bg-[#F2EFF7] overflow-hidden">
                <img
                  src={url}
                  alt={`첨부 이미지 ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {idx === 0 && multiple && (
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 text-[10px] font-semibold bg-[#211A2C]/85 text-[#FAF9FC]">
                    대표
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between px-1.5 py-1.5 border-t border-[#ECE7F3] text-[#574E66]">
                <div className="flex items-center gap-0.5">
                  {multiple && idx > 0 && (
                    <button
                      type="button"
                      onClick={() => moveImage(idx, -1)}
                      aria-label="앞으로 이동"
                      title="앞으로 이동"
                      className="p-1 hover:text-[#211A2C] cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {multiple && idx < images.length - 1 && (
                    <button
                      type="button"
                      onClick={() => moveImage(idx, 1)}
                      aria-label="뒤로 이동"
                      title="뒤로 이동"
                      className="p-1 hover:text-[#211A2C] cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {multiple && idx > 0 && (
                    <button
                      type="button"
                      onClick={() => makeCover(idx)}
                      aria-label="대표 이미지로 지정"
                      title="대표 이미지로 지정"
                      className="p-1 hover:text-[#5B3E8E] cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  aria-label="이미지 삭제"
                  title="삭제"
                  className="p-1 hover:text-[#9E2A2B] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
