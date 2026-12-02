'use client';

import { imageSources, retryUrl, useImageFallback } from '@/lib/use-image-fallback';

import { HOME_HERO_IMAGE } from './hero-banner.constants';
import type { HeroPhotoProps } from './hero-banner.types';

export function HeroPhoto({ image }: HeroPhotoProps) {
  const { ref, src, onError } = useImageFallback(
    image ? imageSources(image.src, HOME_HERO_IMAGE.src, retryUrl(HOME_HERO_IMAGE.src)) : [],
  );
  const alt = image && src === image.src ? image.alt : HOME_HERO_IMAGE.alt;

  return (
    <div
      aria-hidden={src ? undefined : true}
      className="aspect-[4/3] overflow-hidden rounded-[28px] bg-[radial-gradient(120%_90%_at_85%_20%,#3a3a37_0%,#171716_45%,#0c0c0b_100%)] lg:aspect-auto lg:h-[600px]"
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={ref}
          src={src}
          alt={alt}
          fetchPriority="high"
          onError={onError}
          className="h-full w-full object-cover object-center"
        />
      ) : null}
    </div>
  );
}
