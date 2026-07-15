import { Close } from 'flowbite-react-icons/outline';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { Person } from '../../lib/types';

type ParticipantChipInputProps = {
  availablePeople: Person[];
  selected: Person[];
  onAdd: (person: Person) => void;
  onRemove: (personId: string) => void;
  onClearAll: () => void;
};

export function ParticipantChipInput({
  availablePeople,
  selected,
  onAdd,
  onRemove,
  onClearAll,
}: ParticipantChipInputProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(
    () => availablePeople.filter(p => p.name.toLowerCase().includes(query.trim().toLowerCase())),
    [availablePeople, query]
  );

  function addPerson(person: Person) {
    onAdd(person);
    setQuery('');
    setHighlightedIndex(0);
    inputRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex(i => Math.min(i + 1, matches.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex(i => Math.max(i - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const person = matches[highlightedIndex];
      if (person) addPerson(person);
    } else if (event.key === 'Backspace' && query === '' && selected.length > 0) {
      onRemove(selected[selected.length - 1].id);
    }
  }

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-gray-300 bg-gray-50 p-2 pl-3 focus-within:border-primary-500 focus-within:ring-1 focus-within:ring-primary-500 dark:border-gray-600 dark:bg-gray-700">
        {selected.map(person => (
          <span
            key={person.id}
            className="flex items-center gap-1 rounded-full border border-gray-300 bg-white px-2.5 py-1 text-sm text-gray-900 dark:border-gray-500 dark:bg-gray-600 dark:text-white"
          >
            {person.name}
            <button
              type="button"
              onClick={() => onRemove(person.id)}
              aria-label={`Remove ${person.name}`}
              className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <Close className="h-3.5 w-3.5 text-gray-500 hover:text-gray-700 dark:text-gray-300" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            setHighlightedIndex(0);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 150)}
          onKeyDown={handleKeyDown}
          placeholder={selected.length === 0 ? 'Enter names' : ''}
          className="min-w-[6rem] flex-1 border-none bg-transparent p-1 text-sm text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-0 dark:text-white dark:placeholder-gray-400"
        />
        {selected.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            aria-label="Clear all participants"
            className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <Close className="h-4 w-4 text-gray-500 hover:text-gray-700 dark:text-gray-300" />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute z-10 mt-1 w-full rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-600 dark:bg-gray-700">
          {matches.length === 0 ? (
            <p className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
              No one in this group matches
            </p>
          ) : (
            matches.map((person, index) => (
              <button
                key={person.id}
                type="button"
                onMouseDown={e => e.preventDefault()}
                onClick={() => addPerson(person)}
                className={`block w-full px-3 py-2 text-left text-sm text-gray-900 focus:outline-none focus-visible:bg-gray-100 dark:text-white dark:focus-visible:bg-gray-600 ${
                  index === highlightedIndex ? 'bg-gray-100 dark:bg-gray-600' : ''
                }`}
              >
                {person.name}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
