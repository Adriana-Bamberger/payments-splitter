import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { ArchiveBanner } from './ArchiveBanner';

const meta = {
  title: 'Components/ArchiveBanner',
  component: ArchiveBanner,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ArchiveBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

// R24a: shown once every settlement in a group is marked Completed.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/All settled/)).toBeInTheDocument();
    await expect(canvas.getByText(/archived/)).toBeInTheDocument();
  },
};
