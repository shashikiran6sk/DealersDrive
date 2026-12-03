import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HERO_KEYS_IMAGE, HeroKeys } from '@/features/home/hero-keys';

describe('HeroKeys', () => {
  it('draws the committed key photograph at its intrinsic size', () => {
    const { container } = render(<HeroKeys />);

    const photo = container.querySelector('img');
    expect(photo).toHaveAttribute('src', '/images/home-keys.webp');
    expect(photo).toHaveAttribute('width', String(HERO_KEYS_IMAGE.width));
    expect(photo).toHaveAttribute('height', String(HERO_KEYS_IMAGE.height));
  });

  it('is decoration, hidden from assistive technology', () => {
    render(<HeroKeys />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('tries the photograph once more when it fails to load', () => {
    const { container } = render(<HeroKeys />);
    const photo = container.querySelector('img');
    if (!photo) throw new Error('no photograph');

    fireEvent.error(photo);

    expect(container.querySelector('img')).toHaveAttribute('src', '/images/home-keys.webp?retry=1');
  });

  it('leaves no broken image behind when the retry fails too', () => {
    const { container } = render(<HeroKeys />);

    fireEvent.error(container.querySelector('img') ?? document.body);
    fireEvent.error(container.querySelector('img') ?? document.body);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[data-slot="hero-keys"]')).toBeNull();
  });

  it('notices a photograph that failed before the page became interactive', () => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0);

    const { container } = render(<HeroKeys />);

    expect(container.querySelector('[data-slot="hero-keys"]')).toBeNull();
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});
