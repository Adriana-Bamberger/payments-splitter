import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, spyOn, userEvent, within } from 'storybook/test';
import { CodeRevealModal } from './CodeRevealModal';

const meta = {
  title: 'Components/CodeRevealModal',
  component: CodeRevealModal,
  parameters: { layout: 'fullscreen' },
  args: {
    show: true,
    groupName: 'Flatmates',
    code: 'j6d-8gh-skd',
    onContinue: fn(),
  },
} satisfies Meta<typeof CodeRevealModal>;

export default meta;
type Story = StoryObj<typeof meta>;

// Design note (§5.5): the "missing moment" — shown once, right after a group
// is created, so the creator can grab the code to share.
//
// Modal renders via a floating-ui portal to document.body, outside
// canvasElement, so every play function below queries the whole document.
export const Default: Story = {
  play: async () => {
    const canvas = within(document.body);
    await expect(canvas.getByText('Flatmates is ready')).toBeInTheDocument();
    await expect(canvas.getByText('j6d-8gh-skd')).toBeInTheDocument();
  },
};

export const CopyingTheCodeFlipsTheButtonLabel: Story = {
  play: async () => {
    // Headless/CI browsers routinely deny clipboard permission; stub it so
    // this assertion is deterministic instead of environment-dependent.
    spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    const canvas = within(document.body);
    await userEvent.click(canvas.getByRole('button', { name: /copy code/i }));
    await expect(canvas.getByRole('button', { name: /copied/i })).toBeInTheDocument();
    await expect(navigator.clipboard.writeText).toHaveBeenCalledWith('j6d-8gh-skd');
  },
};

export const ContinueNavigatesToTheGroup: Story = {
  play: async ({ args }) => {
    const canvas = within(document.body);
    await userEvent.click(canvas.getByRole('button', { name: 'Continue to group' }));
    await expect(args.onContinue).toHaveBeenCalledTimes(1);
  },
};
