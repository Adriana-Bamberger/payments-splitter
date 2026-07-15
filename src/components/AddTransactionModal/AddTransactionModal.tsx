import { Button, Dropdown, DropdownItem, Modal, ModalBody } from 'flowbite-react';
import { Close, Dollar } from 'flowbite-react-icons/outline';
import { useEffect, useState } from 'react';
import { dollarsToCents } from '../../lib/money';
import { formatPayerLabel, formatSplitDetail, splitModeLabel } from '../../lib/transactionSummary';
import type { Person, PersonId, Split } from '../../lib/types';
import { exactSplitRemainderCents, percentRemainder } from '../../lib/split';
import { ParticipantChipInput } from '../ParticipantChipInput';
import { SplitOptionsPanel } from '../SplitOptionsPanel';

type AddTransactionModalProps = {
  show: boolean;
  people: Person[];
  currentPerson: Person;
  onClose: () => void;
  onConfirm: (input: {
    description: string;
    amountCents: number;
    payerId: PersonId;
    participantIds: PersonId[];
    split: Split;
  }) => Promise<void>;
};

function isSplitValid(split: Split, amountCents: number): boolean {
  if (split.type === 'equal') return true;
  if (split.type === 'exact') return exactSplitRemainderCents(amountCents, split.values) === 0;
  return percentRemainder(split.values) === 0;
}

export function AddTransactionModal({
  show,
  people,
  currentPerson,
  onClose,
  onConfirm,
}: AddTransactionModalProps) {
  const [chipPeople, setChipPeople] = useState<Person[]>([]);
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [payerId, setPayerId] = useState<PersonId>(currentPerson.id);
  const [split, setSplit] = useState<Split>({ type: 'equal' });
  const [splitPanelOpen, setSplitPanelOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const participants = [currentPerson, ...chipPeople];
  const participantIds = participants.map(p => p.id);
  const availablePeople = people.filter(
    p => p.id !== currentPerson.id && !chipPeople.some(c => c.id === p.id)
  );

  // Reset the form each time the modal is (re)opened.
  useEffect(() => {
    if (show) {
      setChipPeople([]);
      setDescription('');
      setAmountInput('');
      setPayerId(currentPerson.id);
      setSplit({ type: 'equal' });
      setSplitPanelOpen(false);
      setSubmitting(false);
      setErrorMessage(null);
    }
  }, [show, currentPerson.id]);

  // A payer who's removed from the participant list can no longer be the payer.
  useEffect(() => {
    if (!participantIds.includes(payerId)) setPayerId(currentPerson.id);
  }, [chipPeople]);

  const amountCents = dollarsToCents(amountInput);
  const validAmountCents = Number.isFinite(amountCents) ? amountCents : 0;
  const canConfirm =
    chipPeople.length >= 1 &&
    description.trim() !== '' &&
    validAmountCents > 0 &&
    isSplitValid(split, validAmountCents);

  async function handleConfirm() {
    if (!canConfirm || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await onConfirm({
        description: description.trim(),
        amountCents: validAmountCents,
        payerId,
        participantIds,
        split,
      });
    } catch {
      setErrorMessage(
        'Something went wrong saving this transaction. Check your connection and try again.'
      );
      setSubmitting(false);
    }
  }

  const payer = participants.find(p => p.id === payerId) ?? currentPerson;
  const summaryDetail = formatSplitDetail({ amountCents: validAmountCents, participantIds, split });

  return (
    <Modal
      show={show}
      onClose={onClose}
      size="4xl"
      theme={{
        content: {
          // flowbite-react merges theme overrides with twMerge rather than
          // replacing them, so the base bg-white/shadow/rounded-lg need an
          // explicit counteracting utility each, not just omission.
          inner:
            'relative flex max-h-[90dvh] flex-col rounded-none bg-transparent shadow-none dark:bg-transparent',
        },
      }}
    >
      <ModalBody className="p-0">
        <div className="flex flex-col items-center justify-center gap-4 p-4 sm:flex-row sm:items-start">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow dark:bg-gray-800">
            <div className="flex items-center justify-between border-b border-gray-200 pb-4 dark:border-gray-600">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Transaction</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-lg p-1.5 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:bg-gray-700"
              >
                <Close className="h-5 w-5 text-gray-500 dark:text-gray-400" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-900 dark:text-white">
                  With <span className="font-bold">you</span> and:
                </label>
                <ParticipantChipInput
                  availablePeople={availablePeople}
                  selected={chipPeople}
                  onAdd={person => setChipPeople(prev => [...prev, person])}
                  onRemove={personId => setChipPeople(prev => prev.filter(p => p.id !== personId))}
                  onClearAll={() => setChipPeople([])}
                />
              </div>

              <input
                type="text"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Description"
                className="block w-full rounded-full border border-gray-300 bg-gray-50 p-2.5 pl-3 text-sm text-gray-900 placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
              />

              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Dollar className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  inputMode="decimal"
                  value={amountInput}
                  onChange={e => setAmountInput(e.target.value)}
                  placeholder="0.00"
                  className="block w-full rounded-full border border-gray-300 bg-gray-50 p-2.5 pl-10 text-sm text-gray-900 placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                />
              </div>

              {/* A <p> can't contain the Dropdown's floating <div> once it's
                  open — Dropdown isn't portaled, so its panel renders inline. */}
              <div className="text-center text-sm text-gray-600 dark:text-gray-300">
                Paid by{' '}
                <Dropdown
                  inline
                  renderTrigger={() => (
                    <button
                      type="button"
                      className="rounded border border-dashed border-primary-400 px-1.5 py-0.5 font-semibold text-primary-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-500"
                    >
                      {formatPayerLabel(payerId, currentPerson.id, payer.name)}
                    </button>
                  )}
                >
                  {participants.map(person => (
                    <DropdownItem key={person.id} onClick={() => setPayerId(person.id)}>
                      {person.name}
                    </DropdownItem>
                  ))}
                </Dropdown>{' '}
                and split{' '}
                <button
                  type="button"
                  onClick={() => setSplitPanelOpen(true)}
                  className="rounded border border-dashed border-primary-400 px-1.5 py-0.5 font-semibold text-primary-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-500"
                >
                  {splitModeLabel(split.type)}
                </button>
                .
                <br />({summaryDetail})
              </div>
            </div>

            {errorMessage && (
              <p className="mt-4 text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
            )}

            <div className="mt-6 flex gap-3 border-t border-gray-200 pt-4 dark:border-gray-600">
              <Button
                color="default"
                pill
                disabled={!canConfirm || submitting}
                onClick={handleConfirm}
              >
                Confirm
              </Button>
              <Button color="alternative" pill onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
            </div>
          </div>

          {splitPanelOpen && (
            <SplitOptionsPanel
              participants={participants}
              amountCents={validAmountCents}
              split={split}
              onChange={setSplit}
              onClose={() => setSplitPanelOpen(false)}
            />
          )}
        </div>
      </ModalBody>
    </Modal>
  );
}
