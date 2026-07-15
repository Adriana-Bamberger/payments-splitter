import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import type { Person, Transaction } from '../../lib/types';
import { TransactionsTable } from './TransactionsTable';

const PEOPLE: Person[] = [
  { id: 'ada', name: 'Ada Lovelace' },
  { id: 'bob', name: 'Bob Smith' },
  { id: 'carol', name: 'Carol Jones' },
];

const TRANSACTIONS: Transaction[] = [
  {
    id: 't1',
    description: 'Dinner',
    amountCents: 9000,
    payerId: 'ada',
    participantIds: ['ada', 'bob', 'carol'],
    split: { type: 'equal' },
    createdAt: new Date().toISOString(),
  },
  {
    id: 't2',
    description: 'Drinks',
    amountCents: 3000,
    payerId: 'bob',
    participantIds: ['ada', 'bob'],
    split: { type: 'equal' },
    createdAt: new Date().toISOString(),
  },
  {
    id: 't3',
    description: 'Solo coffee',
    amountCents: 500,
    payerId: 'ada',
    participantIds: ['ada'],
    split: { type: 'equal' },
    createdAt: new Date().toISOString(),
  },
];

const meta = {
  title: 'Components/TransactionsTable',
  component: TransactionsTable,
  parameters: { layout: 'padded' },
  args: {
    transactions: TRANSACTIONS,
    people: PEOPLE,
    currentPersonId: 'ada',
    locked: false,
    onDeleteConfirmed: fn(),
  },
} satisfies Meta<typeof TransactionsTable>;

export default meta;
type Story = StoryObj<typeof meta>;

// R8/R9: rendered from the current user's (Ada's) perspective — "paid by
// you" for her own transaction, "from Bob Smith" for his, and the
// self-only "Solo coffee" shows no amount in either column.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('You owe $15.00')).toBeInTheDocument();
    await expect(canvas.getByText('You are owed $60.00')).toBeInTheDocument();
    await expect(canvas.getByText(/Dinner/)).toBeInTheDocument();
    await expect(canvas.getByText('Bob Smith')).toBeInTheDocument();
    await expect(canvas.getByText(/Solo coffee/)).toBeInTheDocument();
  },
};

export const FromSomeoneElsesPerspective: Story = {
  args: { currentPersonId: 'bob' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Bob owes his share of Ada's dinner and is owed for the drinks he paid.
    await expect(canvas.getByText(/You owe \$30\.00/)).toBeInTheDocument();
    await expect(canvas.getByText(/You are owed \$15\.00/)).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { transactions: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('You owe $0.00')).toBeInTheDocument();
    await expect(canvas.getByText('You are owed $0.00')).toBeInTheDocument();
  },
};

// R21: once a group is settled, the table becomes read-only history — no
// delete affordance even on hover/focus.
export const Locked: Story = {
  args: { locked: true },
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector('button[aria-label^="Delete"]')
    ).not.toBeInTheDocument();
  },
};

// R10a: hovering (or focusing) a row reveals a trash icon; deleting is
// optimistic with an undo window before the parent is actually notified.
export const DeletingARowShowsAnUndoToast: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = canvas.getByText(/Dinner/).closest('tr')!;
    await userEvent.hover(row);
    await userEvent.click(within(row).getByRole('button', { name: /Delete/ }));

    // Optimistically removed, totals recompute immediately — Dinner was
    // Ada's only "you are owed" contribution, so it drops to $0. (Scoped to
    // the table itself since the undo toast also mentions "Dinner".)
    const table = within(canvas.getByRole('table'));
    await expect(table.queryByText(/Dinner/)).not.toBeInTheDocument();
    await expect(canvas.getByText('You are owed $0.00')).toBeInTheDocument();
    await expect(canvas.getByText(/Deleted.*Dinner/)).toBeInTheDocument();
  },
};

export const UndoRestoresTheRow: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const row = canvas.getByText(/Dinner/).closest('tr')!;
    await userEvent.hover(row);
    await userEvent.click(within(row).getByRole('button', { name: /Delete/ }));
    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));

    await expect(canvas.getByText(/Dinner/)).toBeInTheDocument();
    await expect(canvas.getByText('You are owed $60.00')).toBeInTheDocument();
    await expect(canvas.queryByText(/Deleted/)).not.toBeInTheDocument();
    await expect(args.onDeleteConfirmed).not.toHaveBeenCalled();
  },
};

// Letting the undo window expire actually commits the deletion.
export const DeletionIsConfirmedAfterTheUndoWindow: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const row = canvas.getByText(/Solo coffee/).closest('tr')!;
    await userEvent.hover(row);
    await userEvent.click(within(row).getByRole('button', { name: /Delete/ }));

    await waitFor(() => expect(args.onDeleteConfirmed).toHaveBeenCalledWith('t3'), {
      timeout: 6500,
    });
  },
};
