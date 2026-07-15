import {
  Sidebar,
  SidebarCollapse,
  SidebarItem,
  SidebarItemGroup,
  SidebarItems,
} from 'flowbite-react';
import {
  ArrowDownToBracket,
  ChartPie,
  Clipboard,
  ClipboardCheck,
  User,
  UserRemove,
} from 'flowbite-react-icons/outline';
import { useState } from 'react';
import { groupExportFilename } from '../../lib/groupExport';
import type { Group } from '../../lib/types';
import { ThemeToggle } from '../ThemeToggle';

type DashboardSidebarProps = {
  group: Group;
  onExit: () => void;
};

export function DashboardSidebar({ group, onExit }: DashboardSidebarProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(group.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be denied by the browser/environment; the chip
      // simply won't flip to "Copied" and the code is still visible to copy by hand.
    }
  }

  function handleSaveGroup() {
    const blob = new Blob([JSON.stringify(group, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = groupExportFilename(group);
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Sidebar aria-label="Group navigation" className="w-full shrink-0 md:h-screen md:w-64">
      <div className="flex h-full flex-col">
        <div className="mb-1 flex items-center gap-2 px-2">
          <ChartPie className="h-6 w-6 shrink-0 text-primary-600 dark:text-primary-500" />
          <span className="truncate text-lg font-bold text-primary-600 dark:text-primary-500">
            {group.name}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopyCode}
          className="mb-4 flex w-fit items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 font-mono text-xs text-gray-600 hover:bg-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
        >
          {group.code}
          {copied ? (
            <ClipboardCheck className="h-3.5 w-3.5" />
          ) : (
            <Clipboard className="h-3.5 w-3.5" />
          )}
        </button>

        <SidebarItems>
          <SidebarItemGroup>
            <SidebarCollapse icon={User} label="People" open>
              {group.people.map(person => (
                <SidebarItem key={person.id} as="div">
                  {person.name}
                </SidebarItem>
              ))}
            </SidebarCollapse>
          </SidebarItemGroup>
          <SidebarItemGroup>
            <SidebarItem
              as="button"
              icon={ArrowDownToBracket}
              onClick={handleSaveGroup}
              className="w-full cursor-pointer text-left"
            >
              Save Group
            </SidebarItem>
            <SidebarItem
              as="button"
              icon={UserRemove}
              onClick={onExit}
              className="w-full cursor-pointer text-left"
            >
              Exit
            </SidebarItem>
          </SidebarItemGroup>
        </SidebarItems>

        <div className="mt-auto">
          <p className="px-2 pb-2 text-xs text-gray-400 dark:text-gray-500">All amounts in NZD</p>
          <ThemeToggle />
        </div>
      </div>
    </Sidebar>
  );
}
