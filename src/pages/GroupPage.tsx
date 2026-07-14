import { Button } from 'flowbite-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { AddTransactionModal } from '../components/AddTransactionModal';
import { DashboardSidebar } from '../components/DashboardSidebar';
import { EmptyTransactions } from '../components/EmptyTransactions';
import { TransactionsTable } from '../components/TransactionsTable';
import { clearSession, getSession, store } from '../lib/store';
import type { Group, PersonId, Split } from '../lib/types';

export function GroupPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);

  useEffect(() => {
    const session = getSession();
    if (!code || !session || session.groupCode !== code) {
      navigate('/');
      return;
    }

    store.getGroup(code).then(fetched => {
      if (!fetched) {
        navigate('/');
        return;
      }
      setGroup(fetched);
      setLoading(false);
    });
  }, [code, navigate]);

  if (loading || !group) return null;

  const session = getSession();
  const currentPerson = group.people.find(p => p.name === session?.userName);
  if (!currentPerson) {
    navigate('/');
    return null;
  }

  function handleExit() {
    clearSession();
    navigate('/');
  }

  async function handleDeleteConfirmed(transactionId: string) {
    if (!group) return;
    const updated: Group = {
      ...group,
      transactions: group.transactions.filter(t => t.id !== transactionId),
    };
    await store.saveGroup(updated);
    setGroup(updated);
  }

  async function handleAddTransaction(input: {
    description: string;
    amountCents: number;
    payerId: PersonId;
    participantIds: PersonId[];
    split: Split;
  }) {
    if (!group) return;
    const updated: Group = {
      ...group,
      transactions: [
        ...group.transactions,
        {
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
          ...input,
        },
      ],
    };
    await store.saveGroup(updated);
    setGroup(updated);
    setAddModalOpen(false);
  }

  const locked = group.settledAt !== null;
  const hasTransactions = group.transactions.length > 0;

  return (
    <div className="flex min-h-screen bg-white dark:bg-gray-900">
      <DashboardSidebar group={group} onExit={handleExit} />
      <main className="flex-1 p-8">
        {!locked && (
          <div className="mb-6 flex justify-end gap-3">
            <Button color="default" pill onClick={() => setAddModalOpen(true)}>
              Add Transaction
            </Button>
            {hasTransactions && (
              <Button color="alternative" pill>
                Settle Up
              </Button>
            )}
          </div>
        )}

        {hasTransactions ? (
          <TransactionsTable
            transactions={group.transactions}
            people={group.people}
            currentPersonId={currentPerson.id}
            locked={locked}
            onDeleteConfirmed={handleDeleteConfirmed}
          />
        ) : (
          <EmptyTransactions />
        )}

        <AddTransactionModal
          show={addModalOpen}
          people={group.people}
          currentPerson={currentPerson}
          onClose={() => setAddModalOpen(false)}
          onConfirm={handleAddTransaction}
        />
      </main>
    </div>
  );
}
