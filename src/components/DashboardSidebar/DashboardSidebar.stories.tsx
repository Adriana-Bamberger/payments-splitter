import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, spyOn, userEvent, within } from 'storybook/test';
import type { Group } from '../../lib/types';
import { DashboardSidebar } from './DashboardSidebar';

const GROUP: Group = {
  code: 'j6d-8gh-skd',
  name: 'Flatmates',
  people: [
    { id: 'ada', name: 'Ada Lovelace' },
    { id: 'bob', name: 'Bob Smith' },
  ],
  transactions: [],
  settledAt: null,
  settlements: [],
};

const meta = {
  title: 'Components/DashboardSidebar',
  component: DashboardSidebar,
  parameters: { layout: 'fullscreen' },
  args: {
    group: GROUP,
    onExit: fn(),
  },
} satisfies Meta<typeof DashboardSidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

// R6: group name/logo, People list, Save Group, Exit, and the theme toggle.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Flatmates')).toBeInTheDocument();
    await expect(canvas.getByText('j6d-8gh-skd')).toBeInTheDocument();
    await expect(canvas.getByText('Ada Lovelace')).toBeInTheDocument();
    await expect(canvas.getByText('Bob Smith')).toBeInTheDocument();
    await expect(canvas.getByText('Save Group')).toBeInTheDocument();
    await expect(canvas.getByText('Exit')).toBeInTheDocument();
  },
};

export const CollapsingThePeopleList: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Ada Lovelace')).toBeVisible();
    await userEvent.click(canvas.getByText('People'));
    // The collapsed list stays in the DOM (via the `hidden` attribute)
    // rather than unmounting, so assert on visibility, not presence.
    await expect(canvas.getByText('Ada Lovelace')).not.toBeVisible();
  },
};

// Design note (§5.5): a persistent copy-chip so the code can be re-shared
// after the one-time reveal moment.
export const CopyingTheCode: Story = {
  play: async ({ canvasElement }) => {
    spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('j6d-8gh-skd'));
    await expect(navigator.clipboard.writeText).toHaveBeenCalledWith('j6d-8gh-skd');
  },
};

// R28: exports the group as groupname-codewithoutdashes.json.
export const SavingTheGroupTriggersADownload: Story = {
  play: async ({ canvasElement }) => {
    const clickSpy = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Save Group'));
    await expect(clickSpy).toHaveBeenCalledTimes(1);
  },
};

export const ExitingNotifiesTheParent: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Exit'));
    await expect(args.onExit).toHaveBeenCalledTimes(1);
  },
};
