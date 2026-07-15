import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { StatusPill } from './StatusPill';

const meta = {
  title: 'Components/StatusPill',
  component: StatusPill,
  parameters: { layout: 'centered' },
  args: {
    status: 'pending',
    onChange: fn(),
  },
} satisfies Meta<typeof StatusPill>;

export default meta;
type Story = StoryObj<typeof meta>;

// R23: three semantic states — gray/blue/green, independent of the brand color.
export const Pending: Story = {};

export const InProgress: Story = {
  args: { status: 'in_progress' },
};

export const Completed: Story = {
  args: { status: 'completed' },
};

export const ClickOpensStatusOptions: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Pending' }));

    // All three options are offered, including the current one.
    await expect(canvas.getByRole('button', { name: 'In progress' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Completed' })).toBeInTheDocument();
  },
};

export const SelectingAnOptionNotifiesAndCloses: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Pending' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Completed' }));

    await expect(args.onChange).toHaveBeenCalledWith('completed');
    // Dropdown closes after selection — only the trigger button remains.
    await expect(canvas.queryByRole('button', { name: 'In progress' })).not.toBeInTheDocument();
  },
};
