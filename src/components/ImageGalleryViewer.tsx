import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { MediaFrame } from './MediaFrame.tsx';

interface ImageGalleryViewerProps {
  images: string[];
  altPrefix: string;
  aspectClassName?: string;
}

export function ImageGalleryViewer({
  images,
  altPrefix,
  aspectClassName = 'aspect-[16/9]'
}: ImageGalleryViewerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const safeIndex = images.length > 0 ? Math.min(activeIndex, images.length - 1) : 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [images]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLightboxOpen(false);
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        setActiveIndex((prev) => (prev + 1) % images.length);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [lightboxOpen, images.length]);

  if (images.length === 0) return null;

  const prev = () => setActiveIndex((i) => (i - 1 + images.length) % images.length);
  const next = () => setActiveIndex((i) => (i + 1) % images.length);

  return (
    <div className="space-y-3">
      {/* Main image stage */}
      <div className="relative group bg-[#F2EFF7]">
        <MediaFrame
          src={images[safeIndex]}
          alt={`${altPrefix} 이미지 ${safeIndex + 1}`}
          title={altPrefix}
          className={`${aspectClassName} w-full border border-[#DDD6E8]`}
        />

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="이미지 크게 보기"
          className="absolute top-3 right-3 inline-flex items-center justify-center w-9 h-9 bg-[#211A2C]/70 text-[#FAF9FC] hover:bg-[#5B3E8E] transition-colors cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="이전 이미지"
              className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 bg-[#FAF9FC]/90 text-[#211A2C] border border-[#DDD6E8] hover:bg-[#211A2C] hover:text-[#FAF9FC] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="다음 이미지"
              className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 bg-[#FAF9FC]/90 text-[#211A2C] border border-[#DDD6E8] hover:bg-[#211A2C] hover:text-[#FAF9FC] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="absolute bottom-3 right-3 px-2.5 py-1 text-[11px] font-medium bg-[#211A2C]/80 text-[#FAF9FC] tabular-nums">
              {safeIndex + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {/* Thumbnail strip for multiple images */}
      {images.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {images.map((url, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`${idx + 1}번 이미지 보기`}
                className={`relative w-20 sm:w-24 aspect-[4/3] shrink-0 overflow-hidden border transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-[#5B3E8E] opacity-100'
                    : 'border-[#DDD6E8] opacity-65 hover:opacity-100'
                }`}
              >
                <img
                  src={url}
                  alt={`${altPrefix} 썸네일 ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[70] bg-[#211A2C]/92 flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="이미지 확대 보기"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxOpen(false);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="닫기"
            className="absolute top-5 right-5 w-11 h-11 bg-[#FAF9FC]/15 text-[#FAF9FC] hover:bg-[#5B3E8E] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                aria-label="이전 이미지"
                className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 bg-[#FAF9FC]/15 text-[#FAF9FC] hover:bg-[#5B3E8E] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                aria-label="다음 이미지"
                className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 bg-[#FAF9FC]/15 text-[#FAF9FC] hover:bg-[#5B3E8E] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            className="max-w-5xl max-h-[85vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={images[safeIndex]}
              alt={`${altPrefix} 확대 이미지 ${safeIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[80vh] object-contain"
            />
            {images.length > 1 && (
              <p className="text-xs text-[#D8D1E3] tabular-nums">
                {safeIndex + 1} / {images.length}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
