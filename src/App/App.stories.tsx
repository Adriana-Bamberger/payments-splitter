import type { Meta, StoryObj } from '@storybook/react-vite';
import { within, expect, spyOn } from 'storybook/test';
import { MemoryRouter } from 'react-router';
import { setSession, store } from '../lib/store';
import type { Group } from '../lib/types';
import App from './App';

const GROUP: Group = {
  code: 'j6d-8gh-skd',
  name: 'Flatmates',
  people: [
    { id: 'ada', name: 'Ada Lovelace' },
    { id: 'bob', name: 'Bob Smith' },
  ],
  transactions: [
    {
      id: 't1',
      description: 'Dinner',
      amountCents: 9000,
      payerId: 'ada',
      participantIds: ['ada', 'bob'],
      split: { type: 'equal' },
      createdAt: new Date().toISOString(),
    },
  ],
  settledAt: null,
  settlements: [],
};

const meta = {
  title: 'App/MainWorkspace',
  component: App,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

// Landing page is the entry point at "/" — no session, nothing to load.
export const DefaultWorkspaceView: Story = {
  decorators: [
    Story => (
      <MemoryRouter initialEntries={['/']}>
        <Story />
      </MemoryRouter>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = canvas.getByRole('heading', { level: 1 });

    await expect(heading).toBeInTheDocument();
    await expect(heading.textContent).toContain('Payments Splitter');
  },
};

// The "/group/:code" route with a matching session renders the full
// dashboard, exercising the router + session + store wiring end to end.
export const GroupWorkspaceView: Story = {
  decorators: [
    Story => (
      <MemoryRouter initialEntries={[`/group/${GROUP.code}`]}>
        <Story />
      </MemoryRouter>
    ),
  ],
  loaders: [
    async () => {
      setSession({ groupCode: GROUP.code, userName: 'Ada Lovelace' });
      spyOn(store, 'getGroup').mockResolvedValue(GROUP);
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Flatmates')).toBeInTheDocument();
    await expect(canvas.getByText(/Dinner/)).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Add Transaction' })).toBeInTheDocument();
  },
};
