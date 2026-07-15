import { Close } from 'flowbite-react-icons/outline';
import { useEffect, useState } from 'react';
import { formatCents } from '../../lib/money';
import { exactSplitRemainderCents, percentRemainder, splitEqually } from '../../lib/split';
import type { Person, PersonId, Split } from '../../lib/types';

type SplitOptionsPanelProps = {
  participants: Person[];
  amountCents: number;
  split: Split;
  onChange: (split: Split) => void;
  onClose: () => void;
};

export function SplitOptionsPanel({
  participants,
  amountCents,
  split,
  onChange,
  onClose,
}: SplitOptionsPanelProps) {
  const [exactInputs, setExactInputs] = useState<Record<PersonId, string>>({});
  const [percentInputs, setPercentInputs] = useState<Record<PersonId, string>>({});

  const participantIds = participants.map(p => p.id);
  const participantKey = participantIds.slice().sort().join(',');

  // Only reset when the set of people being split between changes.
  useEffect(() => {
    setExactInputs({});
    setPercentInputs({});
  }, [participantKey]);

  function selectMode(type: Split['type']) {
    if (type === split.type) return;
    if (type === 'equal') onChange({ type: 'equal' });
    else onChange({ type, values: {} });
  }

  function handleExactChange(personId: PersonId, raw: string) {
    const nextInputs = { ...exactInputs, [personId]: raw };
    setExactInputs(nextInputs);
    const values = Object.fromEntries(
      participantIds.map(id => {
        const parsed = Number(nextInputs[id]);
        return [id, Number.isFinite(parsed) && nextInputs[id] ? Math.round(parsed * 100) : 0];
      })
    );
    onChange({ type: 'exact', values });
  }

  function handlePercentChange(personId: PersonId, raw: string) {
    const nextInputs = { ...percentInputs, [personId]: raw };
    setPercentInputs(nextInputs);
    const values = Object.fromEntries(
      participantIds.map(id => {
        const parsed = Number(nextInputs[id]);
        return [id, Number.isFinite(parsed) && nextInputs[id] ? parsed : 0];
      })
    );
    onChange({ type: 'percent', values });
  }

  const exactValues = split.type === 'exact' ? split.values : {};
  const exactTotal = participantIds.reduce((sum, id) => sum + (exactValues[id] ?? 0), 0);
  const exactRemainder = exactSplitRemainderCents(amountCents, exactValues);

  const percentValues = split.type === 'percent' ? split.values : {};
  const percentTotal = participantIds.reduce((sum, id) => sum + (percentValues[id] ?? 0), 0);
  const pctRemainder = percentRemainder(percentValues);

  const equalShares = splitEqually(amountCents, participantIds);

  return (
    <div className="w-full max-w-md shrink-0 rounded-lg bg-white p-6 shadow sm:w-80 dark:bg-gray-800">
      <div className="flex items-center justify-between border-b border-gray-200 pb-4 dark:border-gray-600">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Choose split options</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close split options"
          className="rounded-lg p-1.5 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:bg-gray-700"
        >
          <Close className="h-5 w-5 text-gray-500 dark:text-gray-400" />
        </button>
      </div>

      <div className="mt-4 space-y-3">
        <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-600">
          <label className="flex cursor-pointer items-center justify-between">
            <span className="font-medium text-gray-900 dark:text-white">
              Split by exact amounts
            </span>
            <input
              type="radio"
              checked={split.type === 'exact'}
              onChange={() => selectMode('exact')}
              className="h-4 w-4 border-gray-300 text-primary-600 focus:ring-primary-500"
            />
          </label>
          {split.type === 'exact' && (
            <div className="mt-4 space-y-3 border-t border-gray-200 pt-4 dark:border-gray-600">
              {participants.map(person => (
                <div key={person.id} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-700 dark:text-gray-300">{person.name}</span>
                  <div className="flex items-center gap-1 rounded-lg border border-gray-300 bg-gray-50 px-2 py-1 focus-within:border-primary-500 focus-within:ring-1 focus-within:ring-primary-500 dark:border-gray-600 dark:bg-gray-700">
                    <span className="text-sm text-gray-400">$</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={exactInputs[person.id] ?? ''}
                      onChange={e => handleExactChange(person.id, e.target.value)}
                      className="w-20 border-none bg-transparent p-0 text-right text-sm text-gray-900 focus:outline-none focus:ring-0 dark:text-white"
                    />
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-gray-200 pt-3 dark:border-gray-600">
                <span className="font-bold text-gray-900 dark:text-white">Total</span>
                <div className="text-right">
                  <div className="font-bold text-gray-900 dark:text-white">
                    {formatCents(exactTotal)}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {formatCents(exactRemainder)} left
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-600">
          <label className="flex cursor-pointer items-center justify-between">
            <span className="font-medium text-gray-900 dark:text-white">Split by percentages</span>
            <input
              type="radio"
              checked={split.type === 'percent'}
              onChange={() => selectMode('percent')}
              className="h-4 w-4 border-gray-300 text-primary-600 focus:ring-primary-500"
            />
          </label>
          {split.type === 'percent' && (
            <div className="mt-4 space-y-3 border-t border-gray-200 pt-4 dark:border-gray-600">
              {participants.map(person => (
                <div key={person.id} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-700 dark:text-gray-300">{person.name}</span>
                  <div className="flex items-center gap-1 rounded-lg border border-gray-300 bg-gray-50 px-2 py-1 focus-within:border-primary-500 focus-within:ring-1 focus-within:ring-primary-500 dark:border-gray-600 dark:bg-gray-700">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={percentInputs[person.id] ?? ''}
                      onChange={e => handlePercentChange(person.id, e.target.value)}
                      className="w-16 border-none bg-transparent p-0 text-right text-sm text-gray-900 focus:outline-none focus:ring-0 dark:text-white"
                    />
                    <span className="text-sm text-gray-400">%</span>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-gray-200 pt-3 dark:border-gray-600">
                <span className="font-bold text-gray-900 dark:text-white">Total</span>
                <div className="text-right">
                  <div className="font-bold text-gray-900 dark:text-white">
                    {percentTotal.toFixed(2)}%
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {pctRemainder.toFixed(2)}% left
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-600">
          <label className="flex cursor-pointer items-center justify-between">
            <span className="font-medium text-gray-900 dark:text-white">Split equally</span>
            <input
              type="radio"
              checked={split.type === 'equal'}
              onChange={() => selectMode('equal')}
              className="h-4 w-4 border-gray-300 text-primary-600 focus:ring-primary-500"
            />
          </label>
          {split.type === 'equal' && (
            <div className="mt-4 space-y-2 border-t border-gray-200 pt-4 dark:border-gray-600">
              {participants.map(person => (
                <div key={person.id} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700 dark:text-gray-300">{person.name}</span>
                  <span className="text-gray-900 dark:text-white">
                    {formatCents(equalShares[person.id] ?? 0)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
