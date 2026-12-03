'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

export const IMAGE_RETRY_PARAM = 'retry';

export function retryUrl(src: string): string {
  return `${src}${src.includes('?') ? '&' : '?'}${IMAGE_RETRY_PARAM}=1`;
}

export function imageSources(...candidates: readonly (string | null | undefined)[]): string[] {
  const sources: string[] = [];
  for (const candidate of candidates) {
    if (candidate && !sources.includes(candidate)) sources.push(candidate);
  }
  return sources;
}

export interface ImageFallback {
  ref: RefObject<HTMLImageElement | null>;
  src: string | null;
  onError: () => void;
}

export function useImageFallback(sources: readonly string[]): ImageFallback {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState<readonly string[]>([]);
  const src = sources.find((source) => !failed.includes(source)) ?? null;

  const onError = useCallback(() => {
    if (src === null) return;
    setFailed((previous) => (previous.includes(src) ? previous : [...previous, src]));
  }, [src]);

  useEffect(() => {
    const element = ref.current;
    if (src !== null && element?.complete && element.naturalWidth === 0) onError();
  }, [src, onError]);

  return { ref, src, onError };
}
