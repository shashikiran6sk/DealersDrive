import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, waitFor } from 'storybook/test';

import { HeroKeys } from '@/features/home/hero-keys';

const meta = {
  title: 'Home/HeroKeys',
  component: HeroKeys,
  parameters: { layout: 'padded' },
  argTypes: { className: { control: 'text' } },
} satisfies Meta<typeof HeroKeys>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const PhoneWidth: Story = { parameters: { viewport: { defaultViewport: 'mobile1' } } };

export const FailsToLoad: Story = {
  play: async ({ canvasElement }) => {
    const first = canvasElement.querySelector('img');
    if (first) await fireEvent.error(first);
    await waitFor(() =>
      expect(canvasElement.querySelector('img')).toHaveAttribute(
        'src',
        '/images/home-keys.webp?retry=1',
      ),
    );
    const retry = canvasElement.querySelector('img');
    if (retry) await fireEvent.error(retry);
    await waitFor(() => expect(canvasElement.querySelector('[data-slot="hero-keys"]')).toBeNull());
  },
};
