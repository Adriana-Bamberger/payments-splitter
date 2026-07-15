import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { SettleUpConfirmModal } from './SettleUpConfirmModal';

const meta = {
  title: 'Components/SettleUpConfirmModal',
  component: SettleUpConfirmModal,
  parameters: { layout: 'fullscreen' },
  args: {
    show: true,
    onCancel: fn(),
    onConfirm: fn(),
  },
} satisfies Meta<typeof SettleUpConfirmModal>;

export default meta;
type Story = StoryObj<typeof meta>;

// R20: shown when Settle Up is clicked — the group locks irreversibly on confirm.
//
// Modal renders via a floating-ui portal to document.body, outside
// canvasElement, so every play function below queries the whole document.
export const Default: Story = {
  play: async () => {
    const canvas = within(document.body);
    await expect(canvas.getByText('Are you sure?')).toBeInTheDocument();
    await expect(canvas.getByText(/You will not be able to go and change it/)).toBeInTheDocument();
  },
};

export const CancelDoesNotSettle: Story = {
  play: async ({ args }) => {
    const canvas = within(document.body);
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(args.onCancel).toHaveBeenCalledTimes(1);
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
};

export const ConfirmSettlesUp: Story = {
  play: async ({ args }) => {
    const canvas = within(document.body);
    await userEvent.click(canvas.getByRole('button', { name: 'Yes, Settle Up' }));
    await expect(args.onConfirm).toHaveBeenCalledTimes(1);
  },
};
