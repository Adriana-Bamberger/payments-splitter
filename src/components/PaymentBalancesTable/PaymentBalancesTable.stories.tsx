import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import type { Person, Settlement } from '../../lib/types';
import { PaymentBalancesTable } from './PaymentBalancesTable';

const PEOPLE: Person[] = [
  { id: 'ada', name: 'Ada Lovelace' },
  { id: 'bob', name: 'Bob Smith' },
  { id: 'carol', name: 'Carol Jones' },
];

const SETTLEMENTS: Settlement[] = [
  { id: 's1', fromId: 'bob', toId: 'ada', amountCents: 1500, status: 'pending' },
  { id: 's2', fromId: 'carol', toId: 'ada', amountCents: 3000, status: 'in_progress' },
];

const meta = {
  title: 'Components/PaymentBalancesTable',
  component: PaymentBalancesTable,
  parameters: { layout: 'padded' },
  args: {
    settlements: SETTLEMENTS,
    people: PEOPLE,
    onStatusChange: fn(),
  },
} satisfies Meta<typeof PaymentBalancesTable>;

export default meta;
type Story = StoryObj<typeof meta>;

// R22/R24: the simplified debt list produced by Settle Up.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Bob Smith')).toBeInTheDocument();
    await expect(canvas.getByText('$15.00')).toBeInTheDocument();
    await expect(canvas.getByText('$30.00')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Pending' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'In progress' })).toBeInTheDocument();
  },
};

export const AllCompleted: Story = {
  args: {
    settlements: SETTLEMENTS.map(s => ({ ...s, status: 'completed' })),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('button', { name: 'Completed' })).toHaveLength(2);
  },
};

// R23: anyone can update a settlement's status from here.
export const ChangingAStatusNotifiesTheParent: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const row = canvas.getByText('Bob Smith').closest('tr')!;
    await userEvent.click(within(row).getByRole('button', { name: 'Pending' }));
    await userEvent.click(within(row).getByRole('button', { name: 'In progress' }));

    await expect(args.onStatusChange).toHaveBeenCalledWith('s1', 'in_progress');
  },
};
