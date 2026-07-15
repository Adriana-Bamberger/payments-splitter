import type { Meta, StoryObj } from '@storybook/react-vite';
import { ApiKey, User } from 'flowbite-react-icons/outline';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import { ClearableTextInput } from './ClearableTextInput';

const meta = {
  title: 'Components/ClearableTextInput',
  component: ClearableTextInput,
  parameters: { layout: 'padded' },
  args: {
    id: 'story-input',
    icon: User,
    value: '',
    placeholder: 'Enter your first and last name',
    onChange: fn(),
    onClear: fn(),
  },
} satisfies Meta<typeof ClearableTextInput>;

export default meta;
type Story = StoryObj<typeof meta>;

// Controlled wrapper so typing/clearing actually updates what's displayed —
// the component itself has no internal state, it just renders `value`.
function ControlledClearableTextInput(props: React.ComponentProps<typeof ClearableTextInput>) {
  const [value, setValue] = useState(props.value);
  return (
    <ClearableTextInput
      {...props}
      value={value}
      onChange={next => {
        setValue(next);
        props.onChange(next);
      }}
      onClear={() => {
        setValue('');
        props.onClear();
      }}
    />
  );
}

export const Empty: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByPlaceholderText('Enter your first and last name')).toBeInTheDocument();
    // No clear (×) button until there's something to clear.
    await expect(canvas.queryByLabelText('Clear')).not.toBeInTheDocument();
  },
};

export const Filled: Story = {
  args: { value: 'Ada Lovelace' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByDisplayValue('Ada Lovelace')).toBeInTheDocument();
    await expect(canvas.getByLabelText('Clear')).toBeInTheDocument();
  },
};

export const ErrorState: Story = {
  args: { value: 'Ada', color: 'failure', icon: ApiKey, placeholder: 'Enter the 9 digit code' },
};

export const TypingShowsClearButton: Story = {
  render: args => <ControlledClearableTextInput {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByPlaceholderText('Enter your first and last name');

    await expect(canvas.queryByLabelText('Clear')).not.toBeInTheDocument();
    await userEvent.type(input, 'Bob Smith');
    await expect(input).toHaveValue('Bob Smith');
    await expect(args.onChange).toHaveBeenCalled();
    await expect(canvas.getByLabelText('Clear')).toBeInTheDocument();
  },
};

export const ClickingClearEmptiesTheField: Story = {
  args: { value: 'Ada Lovelace' },
  render: args => <ControlledClearableTextInput {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByLabelText('Clear'));
    await expect(canvas.getByPlaceholderText('Enter your first and last name')).toHaveValue('');
    await expect(args.onClear).toHaveBeenCalledTimes(1);
    await expect(canvas.queryByLabelText('Clear')).not.toBeInTheDocument();
  },
};
