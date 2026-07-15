import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter, Route, Routes, useParams } from 'react-router';
import { expect, spyOn, userEvent, within } from 'storybook/test';
import { store } from '../../lib/store';
import type { Group, Person } from '../../lib/types';
import { JoinGroupForm } from './JoinGroupForm';

const GROUP: Group = {
  code: 'j6d-8gh-skd',
  name: 'Flatmates',
  people: [{ id: 'ada', name: 'Ada Lovelace' }],
  transactions: [],
  settledAt: null,
  settlements: [],
};
const PERSON: Person = { id: 'bob', name: 'Bob Smith' };

function GroupPageStub() {
  const { code } = useParams();
  return <div>Group page for {code}</div>;
}

const meta = {
  title: 'Pages/JoinGroupForm',
  component: JoinGroupForm,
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
} satisfies Meta<typeof JoinGroupForm>;

export default meta;
type Story = StoryObj<typeof meta>;

// R1/R4: name + group code, both required before a join is attempted.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText(/What.s your name/)).toBeInTheDocument();
    await expect(canvas.getByLabelText(/What.s your group.event.s code/)).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: /Join group/ })).toBeInTheDocument();
  },
};

export const InvalidNameShowsAnError: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText(/What.s your name/), 'Ada');
    await userEvent.type(canvas.getByLabelText(/group.event.s code/), 'j6d-8gh-skd');
    await userEvent.click(canvas.getByRole('button', { name: /Join group/ }));

    await expect(canvas.getByText(/Please enter your first and last name/)).toBeInTheDocument();
  },
};

export const InvalidCodeFormatShowsAnError: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText(/What.s your name/), 'Ada Lovelace');
    await userEvent.type(canvas.getByLabelText(/group.event.s code/), 'nope');
    await userEvent.click(canvas.getByRole('button', { name: /Join group/ }));

    await expect(canvas.getByText(/doesn.t look right/)).toBeInTheDocument();
  },
};

export const GroupNotFoundShowsAnError: Story = {
  play: async ({ canvasElement }) => {
    spyOn(store, 'joinGroup').mockResolvedValue({ ok: false, error: 'not_found' });
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText(/What.s your name/), 'Ada Lovelace');
    await userEvent.type(canvas.getByLabelText(/group.event.s code/), 'j6d-8gh-skd');
    await userEvent.click(canvas.getByRole('button', { name: /Join group/ }));

    await expect(canvas.getByText(/couldn.t find a group with that code/)).toBeInTheDocument();
  },
};

// R5: names must be unique within a group.
export const DuplicateNameShowsAnError: Story = {
  play: async ({ canvasElement }) => {
    spyOn(store, 'joinGroup').mockResolvedValue({ ok: false, error: 'duplicate_name' });
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText(/What.s your name/), 'Ada Lovelace');
    await userEvent.type(canvas.getByLabelText(/group.event.s code/), 'j6d-8gh-skd');
    await userEvent.click(canvas.getByRole('button', { name: /Join group/ }));

    await expect(canvas.getByText(/already taken in this group/)).toBeInTheDocument();
  },
};

export const NetworkErrorShowsAFormError: Story = {
  play: async ({ canvasElement }) => {
    spyOn(store, 'joinGroup').mockRejectedValue(new Error('offline'));
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText(/What.s your name/), 'Ada Lovelace');
    await userEvent.type(canvas.getByLabelText(/group.event.s code/), 'j6d-8gh-skd');
    await userEvent.click(canvas.getByRole('button', { name: /Join group/ }));

    await expect(canvas.getByText(/Something went wrong/)).toBeInTheDocument();
  },
};

export const SuccessfulJoinNavigatesToTheGroup: Story = {
  play: async ({ canvasElement }) => {
    spyOn(store, 'joinGroup').mockResolvedValue({ ok: true, group: GROUP, person: PERSON });
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText(/What.s your name/), 'Bob Smith');
    await userEvent.type(canvas.getByLabelText(/group.event.s code/), 'j6d-8gh-skd');
    await userEvent.click(canvas.getByRole('button', { name: /Join group/ }));

    await expect(canvas.getByText(/Group page for j6d-8gh-skd/)).toBeInTheDocument();
  },
};
