import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import type { Person, Split } from '../../lib/types';
import { SplitOptionsPanel } from './SplitOptionsPanel';

const PARTICIPANTS: Person[] = [
  { id: 'ada', name: 'Ada Lovelace' },
  { id: 'bob', name: 'Bob Smith' },
];

const meta = {
  title: 'Components/SplitOptionsPanel',
  component: SplitOptionsPanel,
  parameters: { layout: 'padded' },
  args: {
    participants: PARTICIPANTS,
    amountCents: 10000,
    split: { type: 'equal' },
    onChange: fn(),
    onClose: fn(),
  },
} satisfies Meta<typeof SplitOptionsPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

// Controlled wrapper: the panel reports changes via onChange but doesn't own
// `split` itself, so a real mode-switch/typing flow needs somewhere to apply them.
function ControlledSplitPanel(props: React.ComponentProps<typeof SplitOptionsPanel>) {
  const [split, setSplit] = useState<Split>(props.split);
  return (
    <SplitOptionsPanel
      {...props}
      split={split}
      onChange={next => {
        setSplit(next);
        props.onChange(next);
      }}
    />
  );
}

// R15: read-only preview — no inputs, just each participant's equal share.
export const SplitEqually: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByText('$50.00')).toHaveLength(2);
  },
};

export const ExactAmountsEmpty: Story = {
  args: { split: { type: 'exact', values: {} } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('$0.00')).toBeInTheDocument();
    await expect(canvas.getByText('$100.00 left')).toBeInTheDocument();
  },
};

export const ExactAmountsBalanced: Story = {
  args: { split: { type: 'exact', values: { ada: 8000, bob: 2000 } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText('$100.00 left')).not.toBeInTheDocument();
    await expect(canvas.getByText('$0.00 left')).toBeInTheDocument();
  },
};

export const PercentagesEmpty: Story = {
  args: { split: { type: 'percent', values: {} } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('100.00% left')).toBeInTheDocument();
  },
};

export const PercentagesBalanced: Story = {
  args: { split: { type: 'percent', values: { ada: 20, bob: 80 } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('0.00% left')).toBeInTheDocument();
  },
};

export const SwitchingToExactShowsInputs: Story = {
  render: args => <ControlledSplitPanel {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Split by exact amounts'));

    await expect(args.onChange).toHaveBeenCalledWith({ type: 'exact', values: {} });
    await expect(canvas.getByText('Ada Lovelace')).toBeInTheDocument();
    await expect(canvas.getByText('Bob Smith')).toBeInTheDocument();
  },
};

export const TypingExactAmountsUpdatesTheTotal: Story = {
  args: { split: { type: 'exact', values: {} } },
  render: args => <ControlledSplitPanel {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inputs = canvasElement.querySelectorAll('input[inputmode="decimal"]');
    await userEvent.type(inputs[0], '80');
    await userEvent.type(inputs[1], '20');

    await expect(canvas.getByText('$100.00')).toBeInTheDocument();
    await expect(canvas.getByText('$0.00 left')).toBeInTheDocument();
  },
};

export const TypingPercentagesUpdatesTheTotal: Story = {
  args: { split: { type: 'percent', values: {} } },
  render: args => <ControlledSplitPanel {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inputs = canvasElement.querySelectorAll('input[inputmode="decimal"]');
    await userEvent.type(inputs[0], '20');
    await userEvent.type(inputs[1], '80');

    await expect(canvas.getByText('100.00%')).toBeInTheDocument();
    await expect(canvas.getByText('0.00% left')).toBeInTheDocument();
  },
};

export const CloseButtonNotifiesParent: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByLabelText('Close split options'));
    await expect(args.onClose).toHaveBeenCalledTimes(1);
  },
};
