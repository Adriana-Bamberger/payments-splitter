import {
  Card,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
  Toast,
} from 'flowbite-react';
import { TrashBin } from 'flowbite-react-icons/outline';
import { useMemo, useState } from 'react';
import { formatCents } from '../../lib/money';
import { computePerspective, computeTransactionTotals } from '../../lib/perspective';
import { formatTransactionDetails } from '../../lib/transactionCopy';
import type { Person, PersonId, Transaction } from '../../lib/types';

const UNDO_WINDOW_MS = 5000;

type PendingDeletion = { transaction: Transaction; timeoutId: ReturnType<typeof setTimeout> };

type TransactionsTableProps = {
  transactions: Transaction[];
  people: Person[];
  currentPersonId: PersonId;
  locked: boolean;
  onDeleteConfirmed: (transactionId: string) => void;
};

export function TransactionsTable({
  transactions,
  people,
  currentPersonId,
  locked,
  onDeleteConfirmed,
}: TransactionsTableProps) {
  const [pending, setPending] = useState<Record<string, PendingDeletion>>({});

  const peopleById = useMemo(() => Object.fromEntries(people.map(p => [p.id, p])), [people]);
  const visibleTransactions = transactions.filter(t => !pending[t.id]);
  const totals = computeTransactionTotals(visibleTransactions, currentPersonId);

  function handleDeleteClick(transaction: Transaction) {
    const timeoutId = setTimeout(() => {
      setPending(prev => {
        const rest = { ...prev };
        delete rest[transaction.id];
        return rest;
      });
      onDeleteConfirmed(transaction.id);
    }, UNDO_WINDOW_MS);
    setPending(prev => ({ ...prev, [transaction.id]: { transaction, timeoutId } }));
  }

  function handleUndo(transactionId: string) {
    setPending(prev => {
      const entry = prev[transactionId];
      if (!entry) return prev;
      clearTimeout(entry.timeoutId);
      const rest = { ...prev };
      delete rest[transactionId];
      return rest;
    });
  }

  return (
    <>
      <Card className="w-full">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Transactions</h2>
        <div className="overflow-x-auto">
          <Table striped>
            <TableHead>
              <TableRow>
                <TableHeadCell>Details</TableHeadCell>
                <TableHeadCell>You owe {formatCents(totals.youOweCents)}</TableHeadCell>
                <TableHeadCell>You are owed {formatCents(totals.youAreOwedCents)}</TableHeadCell>
              </TableRow>
            </TableHead>
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-700">
              {visibleTransactions.map(transaction => {
                const payer = peopleById[transaction.payerId];
                const isCurrentUserPayer = transaction.payerId === currentPersonId;
                const perspective = computePerspective(transaction, currentPersonId);
                const details = formatTransactionDetails(
                  transaction.description,
                  payer?.name ?? 'someone who left',
                  isCurrentUserPayer
                );

                return (
                  <TableRow key={transaction.id} className="group">
                    <TableCell className="text-gray-900 dark:text-white">
                      {isCurrentUserPayer ? (
                        details
                      ) : (
                        <>
                          {transaction.description} from{' '}
                          <span className="font-semibold">{payer?.name ?? 'someone who left'}</span>
                        </>
                      )}
                    </TableCell>
                    <TableCell>
                      {perspective.youOweCents > 0 && formatCents(perspective.youOweCents)}
                    </TableCell>
                    <TableCell className="relative">
                      {perspective.youAreOwedCents > 0 && formatCents(perspective.youAreOwedCents)}
                      {!locked && (
                        <button
                          type="button"
                          aria-label={`Delete ${details}`}
                          onClick={() => handleDeleteClick(transaction)}
                          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1.5 text-gray-400 opacity-0 hover:bg-gray-100 hover:text-red-600 focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 group-hover:opacity-100 dark:hover:bg-gray-600"
                        >
                          <TrashBin className="h-4 w-4" />
                        </button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>

      <div className="fixed right-4 bottom-4 z-50 flex flex-col gap-2">
        {Object.values(pending).map(({ transaction }) => (
          <Toast key={transaction.id}>
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Deleted “{transaction.description}”
            </span>
            <button
              type="button"
              onClick={() => handleUndo(transaction.id)}
              className="ml-auto rounded text-sm font-semibold text-primary-600 hover:text-primary-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-500"
            >
              Undo
            </button>
          </Toast>
        ))}
      </div>
    </>
  );
}
