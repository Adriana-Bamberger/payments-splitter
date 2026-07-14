import { Button } from 'flowbite-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { AddTransactionModal } from '../components/AddTransactionModal';
import { ArchiveBanner } from '../components/ArchiveBanner';
import { DashboardSidebar } from '../components/DashboardSidebar';
import { EmptyTransactions } from '../components/EmptyTransactions';
import { PaymentBalancesTable } from '../components/PaymentBalancesTable';
import { SettleUpConfirmModal } from '../components/SettleUpConfirmModal';
import { TransactionsTable } from '../components/TransactionsTable';
import { computeNetBalances } from '../lib/balances';
import { fireCelebrationConfetti } from '../lib/confetti';
import { areAllSettlementsCompleted } from '../lib/settlements';
import { simplifyDebts } from '../lib/simplify';
import { clearSession, getSession, store } from '../lib/store';
import type { Group, PersonId, Settlement, SettlementStatus, Split } from '../lib/types';

// R27 sync note: polling every few seconds is plenty for a fun local
// project — no websockets needed.
const POLL_INTERVAL_MS = 3000;

export function GroupPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [settleConfirmOpen, setSettleConfirmOpen] = useState(false);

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

  // Poll for changes made by others in the group.
  useEffect(() => {
    if (!code) return;
    const intervalId = setInterval(() => {
      store.getGroup(code).then(fetched => {
        if (fetched) setGroup(fetched);
      });
    }, POLL_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [code]);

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

  async function handleSettleUp() {
    if (!group) return;
    const netBalances = computeNetBalances(group.transactions);
    const payments = simplifyDebts(netBalances);
    const settlements: Settlement[] = payments.map(payment => ({
      id: crypto.randomUUID(),
      ...payment,
      status: 'pending',
    }));
    const updated: Group = { ...group, settledAt: new Date().toISOString(), settlements };
    await store.saveGroup(updated);
    setGroup(updated);
    setSettleConfirmOpen(false);
  }

  async function handleStatusChange(settlementId: string, status: SettlementStatus) {
    if (!group) return;
    const wasAllCompleted = areAllSettlementsCompleted(group.settlements);
    const updatedSettlements = group.settlements.map(s =>
      s.id === settlementId ? { ...s, status } : s
    );
    const updated: Group = { ...group, settlements: updatedSettlements };
    await store.saveGroup(updated);
    setGroup(updated);

    if (!wasAllCompleted && areAllSettlementsCompleted(updatedSettlements)) {
      fireCelebrationConfetti();
    }
  }

  const locked = group.settledAt !== null;
  const hasTransactions = group.transactions.length > 0;
  const hasSettlements = group.settlements.length > 0;
  const fullySettled = areAllSettlementsCompleted(group.settlements);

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
              <Button color="alternative" pill onClick={() => setSettleConfirmOpen(true)}>
                Settle Up
              </Button>
            )}
          </div>
        )}

        {fullySettled && <ArchiveBanner />}

        {hasSettlements && (
          <PaymentBalancesTable
            settlements={group.settlements}
            people={group.people}
            onStatusChange={handleStatusChange}
          />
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

        <SettleUpConfirmModal
          show={settleConfirmOpen}
          onCancel={() => setSettleConfirmOpen(false)}
          onConfirm={handleSettleUp}
        />
      </main>
    </div>
  );
}
