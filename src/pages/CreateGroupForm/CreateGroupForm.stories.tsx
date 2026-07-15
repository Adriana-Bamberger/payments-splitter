import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter, Route, Routes, useParams } from 'react-router';
import { expect, spyOn, userEvent, within } from 'storybook/test';
import { store } from '../../lib/store';
import type { Group, Person } from '../../lib/types';
import { CreateGroupForm } from './CreateGroupForm';

const CREATED_GROUP: Group = {
  code: 'j6d-8gh-skd',
  name: 'Flatmates',
  people: [{ id: 'ada', name: 'Ada Lovelace' }],
  transactions: [],
  settledAt: null,
  settlements: [],
};
const CREATOR: Person = { id: 'ada', name: 'Ada Lovelace' };

function GroupPageStub() {
  const { code } = useParams();
  return <div>Group page for {code}</div>;
}

const meta = {
  title: 'Pages/CreateGroupForm',
  component: CreateGroupForm,
  parameters: { layout: 'padded' },
  decorators: [
    Story => (
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Story />} />
          <Route path="/group/:code" element={<GroupPageStub />} />
        </Routes>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof CreateGroupForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText(/What.s your name/)).toBeInTheDocument();
    await expect(canvas.getByLabelText(/What.s your group.event.s name/)).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: /Create group/ })).toBeInTheDocument();
  },
};

export const MissingNameShowsAnError: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText(/group.event.s name/), 'Flatmates');
    await userEvent.click(canvas.getByRole('button', { name: /Create group/ }));

    await expect(canvas.getByText(/Please enter your first and last name/)).toBeInTheDocument();
  },
};

export const MissingGroupNameShowsAnError: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText(/What.s your name/), 'Ada Lovelace');
    await userEvent.click(canvas.getByRole('button', { name: /Create group/ }));

    await expect(canvas.getByText(/Please give your group a name/)).toBeInTheDocument();
  },
};

export const NetworkErrorShowsAFormError: Story = {
  play: async ({ canvasElement }) => {
    spyOn(store, 'createGroup').mockRejectedValue(new Error('offline'));
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText(/What.s your name/), 'Ada Lovelace');
    await userEvent.type(canvas.getByLabelText(/group.event.s name/), 'Flatmates');
    await userEvent.click(canvas.getByRole('button', { name: /Create group/ }));

    await expect(canvas.getByText(/Something went wrong/)).toBeInTheDocument();
  },
};

// R27ish: a successful create reveals the one-time code before the user
// continues on into the group.
export const SuccessfulCreateShowsTheCodeRevealModal: Story = {
  play: async ({ canvasElement }) => {
    spyOn(store, 'createGroup').mockResolvedValue({ group: CREATED_GROUP, person: CREATOR });
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText(/What.s your name/), 'Ada Lovelace');
    await userEvent.type(canvas.getByLabelText(/group.event.s name/), 'Flatmates');
    await userEvent.click(canvas.getByRole('button', { name: /Create group/ }));

    const modal = within(document.body);
    await expect(modal.getByText('j6d-8gh-skd')).toBeInTheDocument();
  },
};

export const ContinuingFromTheCodeRevealNavigatesToTheGroup: Story = {
  play: async ({ canvasElement }) => {
    spyOn(store, 'createGroup').mockResolvedValue({ group: CREATED_GROUP, person: CREATOR });
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText(/What.s your name/), 'Ada Lovelace');
    await userEvent.type(canvas.getByLabelText(/group.event.s name/), 'Flatmates');
    await userEvent.click(canvas.getByRole('button', { name: /Create group/ }));

    const modal = within(document.body);
    await userEvent.click(modal.getByRole('button', { name: /Continue/ }));

    await expect(canvas.getByText(/Group page for j6d-8gh-skd/)).toBeInTheDocument();
  },
};
