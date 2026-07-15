import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';
import { clearSession, setSession, store } from '../../lib/store';
import type { Group } from '../../lib/types';
import { GroupPage } from './GroupPage';

const PEOPLE = [
  { id: 'ada', name: 'Ada Lovelace' },
  { id: 'bob', name: 'Bob Smith' },
];

const GROUP_ACTIVE: Group = {
  code: 'j6d-8gh-skd',
  name: 'Flatmates',
  people: PEOPLE,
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

const GROUP_EMPTY: Group = { ...GROUP_ACTIVE, transactions: [] };

const GROUP_SETTLED_INCOMPLETE: Group = {
  ...GROUP_ACTIVE,
  settledAt: new Date().toISOString(),
  settlements: [{ id: 's1', fromId: 'bob', toId: 'ada', amountCents: 4500, status: 'pending' }],
};

const GROUP_SETTLED_COMPLETE: Group = {
  ...GROUP_ACTIVE,
  settledAt: new Date().toISOString(),
  settlements: [{ id: 's1', fromId: 'bob', toId: 'ada', amountCents: 4500, status: 'completed' }],
};

function LandingStub() {
  return <div>Landing page</div>;
}

function withGroupRoute(initialPath: string): Decorator {
  function GroupRouteDecorator(Story: Parameters<Decorator>[0]) {
    return (
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/group/:code" element={<Story />} />
          <Route path="/" element={<LandingStub />} />
        </Routes>
      </MemoryRouter>
    );
  }
  return GroupRouteDecorator;
}

const meta = {
  title: 'Pages/GroupPage',
  component: GroupPage,
  parameters: { layout: 'fullscreen' },
  decorators: [withGroupRoute(`/group/${GROUP_ACTIVE.code}`)],
} satisfies Meta<typeof GroupPage>;

export default meta;
type Story = StoryObj<typeof meta>;

function asAda() {
  setSession({ groupCode: GROUP_ACTIVE.code, userName: 'Ada Lovelace' });
}

export const Default: Story = {
  loaders: [
    async () => {
      asAda();
      spyOn(store, 'getGroup').mockResolvedValue(GROUP_ACTIVE);
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Flatmates')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Add Transaction' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Settle Up' })).toBeInTheDocument();
    await expect(canvas.getByText(/Dinner/)).toBeInTheDocument();
  },
};

export const EmptyGroupShowsTheEmptyState: Story = {
  loaders: [
    async () => {
      asAda();
      spyOn(store, 'getGroup').mockResolvedValue(GROUP_EMPTY);
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText('Click the Add Transaction button to get started')
    ).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Add Transaction' })).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Settle Up' })).not.toBeInTheDocument();
  },
};

// R25/R26: once settled the group is locked — no more Add/Settle Up — but
// it isn't archived until every settlement is completed.
export const SettledButNotFullyPaidYet: Story = {
  loaders: [
    async () => {
      asAda();
      spyOn(store, 'getGroup').mockResolvedValue(GROUP_SETTLED_INCOMPLETE);
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Pending' })).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Add Transaction' })).not.toBeInTheDocument();
    await expect(canvas.queryByText(/archived/)).not.toBeInTheDocument();
  },
};

export const FullySettledShowsTheArchiveBanner: Story = {
  loaders: [
    async () => {
      asAda();
      spyOn(store, 'getGroup').mockResolvedValue(GROUP_SETTLED_COMPLETE);
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/archived/)).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Completed' })).toBeInTheDocument();
  },
};

export const LoadFailureOffersATryAgainButton: Story = {
  loaders: [
    async () => {
      asAda();
      spyOn(store, 'getGroup').mockRejectedValue(new Error('offline'));
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/couldn.t load this group/)).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  },
};

export const TryAgainRecoversFromALoadFailure: Story = {
  loaders: [
    async () => {
      asAda();
      const getGroup = spyOn(store, 'getGroup');
      getGroup.mockRejectedValueOnce(new Error('offline'));
      getGroup.mockResolvedValue(GROUP_ACTIVE);
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));

    await expect(canvas.getByText('Flatmates')).toBeInTheDocument();
  },
};

// No session (or a session for a different group) bounces back to the
// landing page rather than showing someone else's data.
export const NoMatchingSessionRedirectsHome: Story = {
  loaders: [
    async () => {
      clearSession();
      spyOn(store, 'getGroup').mockResolvedValue(GROUP_ACTIVE);
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Landing page')).toBeInTheDocument();
  },
};

export const AddingATransactionUpdatesTheTable: Story = {
  loaders: [
    async () => {
      asAda();
      spyOn(store, 'getGroup').mockResolvedValue(GROUP_ACTIVE);
      spyOn(store, 'saveGroup').mockImplementation(async g => g);
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Add Transaction' }));

    const modal = within(document.body);
    await userEvent.type(modal.getByPlaceholderText('Enter names'), 'Bob');
    await userEvent.click(modal.getByRole('button', { name: 'Bob Smith' }));
    await userEvent.type(modal.getByPlaceholderText('Description'), 'Groceries');
    await userEvent.type(modal.getByPlaceholderText('0.00'), '40');
    await userEvent.click(modal.getByRole('button', { name: 'Confirm' }));

    await expect(canvas.getByText(/Groceries/)).toBeInTheDocument();
    await expect(store.saveGroup).toHaveBeenCalled();
  },
};

export const SettlingUpLocksTheGroup: Story = {
  loaders: [
    async () => {
      asAda();
      spyOn(store, 'getGroup').mockResolvedValue(GROUP_ACTIVE);
      spyOn(store, 'saveGroup').mockImplementation(async g => g);
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Settle Up' }));

    const modal = within(document.body);
    await userEvent.click(modal.getByRole('button', { name: 'Yes, Settle Up' }));

    await waitFor(() =>
      expect(canvas.queryByRole('button', { name: 'Settle Up' })).not.toBeInTheDocument()
    );
    await expect(canvas.getByRole('button', { name: 'Pending' })).toBeInTheDocument();
  },
};

// R24: marking the last outstanding settlement as Completed is what
// actually flips the group into its archived, fully-settled-up state.
export const MarkingTheLastSettlementCompletedArchivesTheGroup: Story = {
  loaders: [
    async () => {
      asAda();
      spyOn(store, 'getGroup').mockResolvedValue(GROUP_SETTLED_INCOMPLETE);
      spyOn(store, 'saveGroup').mockImplementation(async g => g);
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText(/archived/)).not.toBeInTheDocument();

    // "Bob Smith" also appears in the sidebar's People list, so scope via
    // the settlement's status pill (unique) rather than the person's name.
    const row = canvas.getByRole('button', { name: 'Pending' }).closest('tr')!;
    await userEvent.click(within(row).getByRole('button', { name: 'Pending' }));
    await userEvent.click(within(row).getByRole('button', { name: 'Completed' }));

    await waitFor(() => expect(canvas.getByText(/archived/)).toBeInTheDocument());
    await expect(store.saveGroup).toHaveBeenCalled();
  },
};

export const ExitingClearsTheSessionAndGoesHome: Story = {
  loaders: [
    async () => {
      asAda();
      spyOn(store, 'getGroup').mockResolvedValue(GROUP_ACTIVE);
      return {};
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Flatmates')).toBeInTheDocument();
    await userEvent.click(canvas.getByText('Exit'));

    await expect(canvas.getByText('Landing page')).toBeInTheDocument();
  },
};
