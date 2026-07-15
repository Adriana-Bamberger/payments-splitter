import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { EmptyTransactionsIllustration } from './EmptyTransactionsIllustration';

const meta = {
  title: 'Components/EmptyTransactionsIllustration',
  component: EmptyTransactionsIllustration,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof EmptyTransactionsIllustration>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toBeInTheDocument();
  },
};
