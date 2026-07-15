import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { EmptyTransactions } from './EmptyTransactions';

const meta = {
  title: 'Components/EmptyTransactions',
  component: EmptyTransactions,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof EmptyTransactions>;

export default meta;
type Story = StoryObj<typeof meta>;

// R7: the dashboard's empty state, shown before any transaction is added.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'Transactions' })).toBeInTheDocument();
    await expect(
      canvas.getByText('Click the Add Transaction button to get started')
    ).toBeInTheDocument();
  },
};
