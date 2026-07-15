import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import type { Person } from '../../lib/types';
import { ParticipantChipInput } from './ParticipantChipInput';

const PEOPLE: Person[] = [
  { id: 'bob', name: 'Bob Smith' },
  { id: 'carol', name: 'Carol Jones' },
  { id: 'karen-a', name: 'Karen Aby' },
  { id: 'karen-b', name: 'Karen Brown' },
];

const meta = {
  title: 'Components/ParticipantChipInput',
  component: ParticipantChipInput,
  parameters: { layout: 'padded' },
  args: {
    availablePeople: PEOPLE,
    selected: [],
    onAdd: fn(),
    onRemove: fn(),
    onClearAll: fn(),
  },
} satisfies Meta<typeof ParticipantChipInput>;

export default meta;
type Story = StoryObj<typeof meta>;

// Controlled wrapper: the component itself holds no chip-selection state,
// it just renders `selected`/`availablePeople` — so a real add/remove flow
// needs somewhere to actually apply those changes.
function ControlledChipInput(props: React.ComponentProps<typeof ParticipantChipInput>) {
  const [selected, setSelected] = useState(props.selected);
  const available = props.availablePeople.filter(p => !selected.some(s => s.id === p.id));
  return (
    <ParticipantChipInput
      {...props}
      selected={selected}
      availablePeople={available}
      onAdd={person => {
        setSelected(prev => [...prev, person]);
        props.onAdd(person);
      }}
      onRemove={personId => {
        setSelected(prev => prev.filter(p => p.id !== personId));
        props.onRemove(personId);
      }}
      onClearAll={() => {
        setSelected([]);
        props.onClearAll();
      }}
    />
  );
}

export const Empty: Story = {};

export const WithSelectedChips: Story = {
  args: { selected: [PEOPLE[0], PEOPLE[1]], availablePeople: [PEOPLE[2], PEOPLE[3]] },
};

export const TypingFiltersSuggestions: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByPlaceholderText('Enter names');
    await userEvent.type(input, 'Kar');

    await expect(canvas.getByRole('button', { name: 'Karen Aby' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Karen Brown' })).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Bob Smith' })).not.toBeInTheDocument();
  },
};

// R12: matching nobody shows a quiet message rather than an empty dropdown.
export const NoMatches: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByPlaceholderText('Enter names'), 'zzz');
    await expect(canvas.getByText('No one in this group matches')).toBeInTheDocument();
  },
};

export const ClickingASuggestionAddsAChip: Story = {
  render: args => <ControlledChipInput {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByPlaceholderText('Enter names'), 'Bob');
    await userEvent.click(canvas.getByRole('button', { name: 'Bob Smith' }));

    await expect(args.onAdd).toHaveBeenCalledWith(PEOPLE[0]);
    await expect(canvas.getByText('Bob Smith')).toBeInTheDocument();
    // The input clears and the added person no longer appears as a suggestion.
    await expect(canvas.getByPlaceholderText('')).toHaveValue('');
  },
};

export const EnterKeyAddsTheHighlightedSuggestion: Story = {
  render: args => <ControlledChipInput {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByPlaceholderText('Enter names');
    await userEvent.type(input, 'Kar');
    // Second match ("Karen Brown") via one ArrowDown, then Enter.
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Enter}');

    await expect(args.onAdd).toHaveBeenCalledWith(PEOPLE[3]);
  },
};

export const RemovingAChip: Story = {
  render: args => <ControlledChipInput {...args} />,
  args: { selected: [PEOPLE[0]], availablePeople: [PEOPLE[1], PEOPLE[2], PEOPLE[3]] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Bob Smith')).toBeInTheDocument();
    await userEvent.click(canvas.getByLabelText('Remove Bob Smith'));

    await expect(args.onRemove).toHaveBeenCalledWith('bob');
    await expect(canvas.queryByText('Bob Smith')).not.toBeInTheDocument();
  },
};

export const BackspaceOnEmptyQueryRemovesLastChip: Story = {
  render: args => <ControlledChipInput {...args} />,
  args: { selected: [PEOPLE[0], PEOPLE[1]], availablePeople: [PEOPLE[2], PEOPLE[3]] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByPlaceholderText('');
    await userEvent.click(input);
    await userEvent.keyboard('{Backspace}');

    await expect(args.onRemove).toHaveBeenCalledWith(PEOPLE[1].id);
  },
};

export const ClearAllRemovesEveryChip: Story = {
  render: args => <ControlledChipInput {...args} />,
  args: { selected: [PEOPLE[0], PEOPLE[1]], availablePeople: [PEOPLE[2], PEOPLE[3]] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByLabelText('Clear all participants'));

    await expect(args.onClearAll).toHaveBeenCalledTimes(1);
    await expect(canvas.queryByText('Bob Smith')).not.toBeInTheDocument();
    await expect(canvas.queryByText('Carol Jones')).not.toBeInTheDocument();
  },
};
