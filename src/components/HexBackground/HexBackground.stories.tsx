import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { HexBackground } from './HexBackground';

const meta = {
  title: 'Components/HexBackground',
  component: HexBackground,
  parameters: { layout: 'fullscreen' },
  decorators: [
    Story => (
      <div className="relative h-64 w-full bg-white">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof HexBackground>;

export default meta;
type Story = StoryObj<typeof meta>;

// Decorative landing-page backdrop (LandingPage) — a repeating hex-grid SVG
// pattern, absolutely positioned to fill its relative parent.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector('svg');
    await expect(svg).toBeInTheDocument();
    await expect(canvasElement.querySelector('pattern#hex-grid')).toBeInTheDocument();
  },
};

export const OnDarkBackground: Story = {
  decorators: [
    Story => (
      <div className="dark relative h-64 w-full bg-gray-900">
        <Story />
      </div>
    ),
  ],
};
