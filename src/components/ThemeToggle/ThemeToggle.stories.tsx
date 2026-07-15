import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { ThemeToggle } from './ThemeToggle';

// This component reads its initial state from real localStorage at mount
// time, so a `loaders` reset (which runs *before* the story renders) is
// required — resetting inside `play` alone is too late, since by then the
// component has already initialized from whatever the previous story left
// behind in localStorage.
function resetTheme() {
  localStorage.removeItem('payments-splitter:theme');
  document.documentElement.classList.remove('dark');
}

const meta = {
  title: 'Components/ThemeToggle',
  component: ThemeToggle,
  parameters: { layout: 'padded' },
  loaders: [
    async () => {
      resetTheme();
      return {};
    },
  ],
} satisfies Meta<typeof ThemeToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('switch');
    await expect(toggle).not.toBeChecked();
    await expect(document.documentElement.classList.contains('dark')).toBe(false);
  },
};

export const ClickingSwitchesToDark: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('switch');

    await userEvent.click(toggle);

    await expect(toggle).toBeChecked();
    await expect(document.documentElement.classList.contains('dark')).toBe(true);
    await expect(localStorage.getItem('payments-splitter:theme')).toBe('dark');
  },
};

export const ClickingTwiceReturnsToLight: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('switch');

    await userEvent.click(toggle);
    await userEvent.click(toggle);

    await expect(toggle).not.toBeChecked();
    await expect(document.documentElement.classList.contains('dark')).toBe(false);
    await expect(localStorage.getItem('payments-splitter:theme')).toBe('light');
  },
};
