import { useState } from 'react';
import type { SettlementStatus } from '../../lib/types';

// Design note (§5.2): status pills stay semantic and independent of the
// brand color so they read as state, not actions.
const STATUS_STYLES: Record<SettlementStatus, string> = {
  pending: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
};

const STATUS_LABELS: Record<SettlementStatus, string> = {
  pending: 'Pending',
  in_progress: 'In progress',
  completed: 'Completed',
};

const STATUS_ORDER: SettlementStatus[] = ['pending', 'in_progress', 'completed'];

type StatusPillProps = {
  status: SettlementStatus;
  onChange: (status: SettlementStatus) => void;
};

// R23: anyone in the group can update a settlement's status via this dropdown.
// Built as a self-positioned popover (rather than Flowbite's Dropdown, which
// isn't portaled) since it lives inside a <table> — absolutely-positioned
// floating elements nested in table markup miscompute their containing block
// across browsers.
export function StatusPill({ status, onChange }: StatusPillProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setIsOpen(open => !open)}
        onBlur={() => setTimeout(() => setIsOpen(false), 150)}
        className={`rounded-full px-3 py-1 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1 ${STATUS_STYLES[status]}`}
      >
        {STATUS_LABELS[status]}
      </button>

      {isOpen && (
        <div className="absolute z-10 mt-1 space-y-1 rounded-lg border border-gray-200 bg-white p-2 shadow-lg dark:border-gray-600 dark:bg-gray-700">
          {STATUS_ORDER.map(s => (
            <button
              key={s}
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => {
                onChange(s);
                setIsOpen(false);
              }}
              className={`block w-full rounded-full px-3 py-1 text-left text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${STATUS_STYLES[s]}`}
            >
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
