'use client';

import { cn } from '@/lib/cn';
import { imageSources, retryUrl, useImageFallback } from '@/lib/use-image-fallback';

import { HERO_KEYS_IMAGE } from './hero-keys.constants';
import type { HeroKeysProps } from './hero-keys.types';

const SOURCES = imageSources(HERO_KEYS_IMAGE.src, retryUrl(HERO_KEYS_IMAGE.src));

export function HeroKeys({ className }: HeroKeysProps) {
  const { ref, src, onError } = useImageFallback(SOURCES);

  if (src === null) return null;

  return (
    <div
      data-slot="hero-keys"
      aria-hidden="true"
      className={cn(
        'flex h-[190px] max-w-[560px] items-end justify-center lg:h-[260px]',
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={src}
        width={HERO_KEYS_IMAGE.width}
        height={HERO_KEYS_IMAGE.height}
        alt=""
        decoding="async"
        onError={onError}
        className="h-full w-auto max-w-full object-contain"
      />
    </div>
  );
}
