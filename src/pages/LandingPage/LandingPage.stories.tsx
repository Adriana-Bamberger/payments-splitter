import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { expect, userEvent, within } from 'storybook/test';
import { LandingPage } from './LandingPage';

const meta = {
  title: 'Pages/LandingPage',
  component: LandingPage,
  parameters: { layout: 'fullscreen' },
  decorators: [
    Story => (
      <MemoryRouter initialEntries={['/']}>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof LandingPage>;

export default meta;
type Story = StoryObj<typeof meta>;

// R1: "Join a group" is the default active tab.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'Payments Splitter' })).toBeInTheDocument();
    await expect(canvas.getByLabelText(/group.event.s code/)).toBeInTheDocument();
  },
};

export const SwitchingToCreateAGroup: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('tab', { name: /Create a group/ }));

    await expect(canvas.getByLabelText(/group.event.s name/)).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: /Create group/ })).toBeInTheDocument();
  },
};
