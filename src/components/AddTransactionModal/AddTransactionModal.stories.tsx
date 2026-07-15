import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import type { Person } from '../../lib/types';
import { AddTransactionModal } from './AddTransactionModal';

const ADA: Person = { id: 'ada', name: 'Ada Lovelace' };
const PEOPLE: Person[] = [
  ADA,
  { id: 'bob', name: 'Bob Smith' },
  { id: 'carol', name: 'Carol Jones' },
];

const meta = {
  title: 'Components/AddTransactionModal',
  component: AddTransactionModal,
  parameters: { layout: 'fullscreen' },
  args: {
    show: true,
    people: PEOPLE,
    currentPerson: ADA,
    onClose: fn(),
    onConfirm: fn(),
  },
} satisfies Meta<typeof AddTransactionModal>;

export default meta;
type Story = StoryObj<typeof meta>;

// Modal renders via a floating-ui portal to document.body, outside
// canvasElement, so every play function below queries the whole document.

// R11/R17: empty form — Confirm stays disabled until it's valid.
export const Default: Story = {
  play: async () => {
    const canvas = within(document.body);
    await expect(canvas.getByText('Add Transaction')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Confirm' })).toBeDisabled();
  },
};

// R11-R13/R17: adding a participant, description, and amount is enough for
// the default equal split, which turns Confirm on.
export const FillingOutABasicEqualSplit: Story = {
  play: async () => {
    const canvas = within(document.body);
    await userEvent.type(canvas.getByPlaceholderText('Enter names'), 'Bob');
    await userEvent.click(canvas.getByRole('button', { name: 'Bob Smith' }));
    await userEvent.type(canvas.getByPlaceholderText('Description'), 'Dinner');
    await userEvent.type(canvas.getByPlaceholderText('0.00'), '100');

    await expect(canvas.getByText(/\$50\.00\/person/)).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Confirm' })).toBeEnabled();
  },
};

// R14: the "Paid by" token opens a dropdown of every current participant,
// including the current user (shown as "you" once selected).
export const ChangingThePayer: Story = {
  play: async () => {
    const canvas = within(document.body);
    await userEvent.type(canvas.getByPlaceholderText('Enter names'), 'Bob');
    await userEvent.click(canvas.getByRole('button', { name: 'Bob Smith' }));

    await userEvent.click(canvas.getByRole('button', { name: 'you' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Bob Smith' }));

    await expect(canvas.getByRole('button', { name: 'Bob Smith' })).toBeInTheDocument();
  },
};

// Removing a chip that's currently set as payer falls back to "you" (the
// modal can't leave a non-participant selected as payer).
export const RemovingTheCurrentPayerResetsToYou: Story = {
  play: async () => {
    const canvas = within(document.body);
    await userEvent.type(canvas.getByPlaceholderText('Enter names'), 'Bob');
    await userEvent.click(canvas.getByRole('button', { name: 'Bob Smith' }));
    await userEvent.click(canvas.getByRole('button', { name: 'you' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Bob Smith' }));
    await expect(canvas.getByRole('button', { name: 'Bob Smith' })).toBeInTheDocument();

    await userEvent.click(canvas.getByLabelText('Remove Bob Smith'));

    await expect(canvas.getByRole('button', { name: 'you' })).toBeInTheDocument();
  },
};

// R15/R17: the split-options panel opens beside the form; exact amounts
// must balance before Confirm re-enables.
export const SwitchingToExactAmounts: Story = {
  play: async () => {
    const canvas = within(document.body);
    await userEvent.type(canvas.getByPlaceholderText('Enter names'), 'Bob');
    await userEvent.click(canvas.getByRole('button', { name: 'Bob Smith' }));
    await userEvent.type(canvas.getByPlaceholderText('Description'), 'Dinner');
    await userEvent.type(canvas.getByPlaceholderText('0.00'), '100');

    await userEvent.click(canvas.getByRole('button', { name: 'equally' }));
    await userEvent.click(canvas.getByText('Split by exact amounts'));
    await expect(canvas.getByRole('button', { name: 'Confirm' })).toBeDisabled();

    // Scoped to the split panel — the main Amount field is also inputmode="decimal".
    const splitPanel = canvas.getByText('Choose split options').closest('div')!.parentElement!;
    const exactInputs = splitPanel.querySelectorAll('input[inputmode="decimal"]');
    await userEvent.type(exactInputs[0], '80');
    await userEvent.type(exactInputs[1], '20');

    await expect(canvas.getByRole('button', { name: 'Confirm' })).toBeEnabled();
    await expect(canvas.getByText(/\$80\.00 - \$20\.00/)).toBeInTheDocument();
  },
};

export const SwitchingToPercentages: Story = {
  play: async () => {
    const canvas = within(document.body);
    await userEvent.type(canvas.getByPlaceholderText('Enter names'), 'Bob');
    await userEvent.click(canvas.getByRole('button', { name: 'Bob Smith' }));
    await userEvent.type(canvas.getByPlaceholderText('Description'), 'Dinner');
    await userEvent.type(canvas.getByPlaceholderText('0.00'), '100');

    await userEvent.click(canvas.getByRole('button', { name: 'equally' }));
    await userEvent.click(canvas.getByText('Split by percentages'));

    // Scoped to the split panel — the main Amount field is also inputmode="decimal".
    const splitPanel = canvas.getByText('Choose split options').closest('div')!.parentElement!;
    const percentInputs = splitPanel.querySelectorAll('input[inputmode="decimal"]');
    await userEvent.type(percentInputs[0], '30');
    await userEvent.type(percentInputs[1], '70');

    await expect(canvas.getByRole('button', { name: 'Confirm' })).toBeEnabled();
    await expect(canvas.getByText(/30% \+ 70%/)).toBeInTheDocument();
  },
};

// R19: Cancel closes without saving anything.
export const CancelDoesNotConfirm: Story = {
  play: async ({ args }) => {
    const canvas = within(document.body);
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
};

export const ConfirmingCallsOnConfirmWithThePayload: Story = {
  play: async ({ args }) => {
    const canvas = within(document.body);
    await userEvent.type(canvas.getByPlaceholderText('Enter names'), 'Bob');
    await userEvent.click(canvas.getByRole('button', { name: 'Bob Smith' }));
    await userEvent.type(canvas.getByPlaceholderText('Description'), 'Dinner');
    await userEvent.type(canvas.getByPlaceholderText('0.00'), '100');
    await userEvent.click(canvas.getByRole('button', { name: 'Confirm' }));

    await expect(args.onConfirm).toHaveBeenCalledWith({
      description: 'Dinner',
      amountCents: 10000,
      payerId: 'ada',
      participantIds: ['ada', 'bob'],
      split: { type: 'equal' },
    });
  },
};

// A failed save shows an error and re-enables Confirm instead of leaving the
// button stuck disabled with no feedback.
export const ConfirmFailureShowsAnErrorAndReenables: Story = {
  args: {
    onConfirm: fn(() => Promise.reject(new Error('network down'))),
  },
  play: async () => {
    const canvas = within(document.body);
    await userEvent.type(canvas.getByPlaceholderText('Enter names'), 'Bob');
    await userEvent.click(canvas.getByRole('button', { name: 'Bob Smith' }));
    await userEvent.type(canvas.getByPlaceholderText('Description'), 'Dinner');
    await userEvent.type(canvas.getByPlaceholderText('0.00'), '100');
    await userEvent.click(canvas.getByRole('button', { name: 'Confirm' }));

    await expect(
      canvas.getByText(/Something went wrong saving this transaction/)
    ).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Confirm' })).toBeEnabled();
  },
};
