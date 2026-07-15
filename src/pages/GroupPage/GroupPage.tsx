import { Button } from 'flowbite-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { AddTransactionModal } from '../../components/AddTransactionModal';
import { ArchiveBanner } from '../../components/ArchiveBanner';
import { DashboardSidebar } from '../../components/DashboardSidebar';
import { EmptyTransactions } from '../../components/EmptyTransactions';
import { PaymentBalancesTable } from '../../components/PaymentBalancesTable';
import { SettleUpConfirmModal } from '../../components/SettleUpConfirmModal';
import { TransactionsTable } from '../../components/TransactionsTable';
import { computeNetBalances } from '../../lib/balances';
import { fireCelebrationConfetti } from '../../lib/confetti';
import { areAllSettlementsCompleted } from '../../lib/settlements';
import { simplifyDebts } from '../../lib/simplify';
import { clearSession, getSession, store } from '../../lib/store';
import type { Group, PersonId, Settlement, SettlementStatus, Split } from '../../lib/types';

// R27 sync note: polling every few seconds is plenty for a fun local
// project — no websockets needed.
const POLL_INTERVAL_MS = 3000;

const SAVE_ERROR_MESSAGE =
  'Something went wrong saving your changes. Check your connection and try again.';

export function GroupPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [settleConfirmOpen, setSettleConfirmOpen] = useState(false);

  useEffect(() => {
    const session = getSession();
    if (!code || !session || session.groupCode !== code) {
      navigate('/');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    store
      .getGroup(code)
      .then(fetched => {
        if (cancelled) return;
        if (!fetched) {
          navigate('/');
          return;
        }
        setGroup(fetched);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
          setLoadError(true);
        }
      });
    return () => {
      cancelled = true;
    };
    // loadAttempt is only a dependency so "Try again" can force this effect to rerun.
  }, [code, navigate, loadAttempt]);

  // Poll for changes made by others in the group. Failures are silent —
  // a transient blip shouldn't interrupt the session, it'll retry in 3s.
  useEffect(() => {
    if (!code) return;
    const intervalId = setInterval(() => {
      store
        .getGroup(code)
        .then(fetched => {
          if (fetched) setGroup(fetched);
        })
        .catch(() => {});
    }, POLL_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [code]);

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6 dark:bg-gray-900">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-300">
            We couldn&rsquo;t load this group. Check your connection and try again.
          </p>
          <Button color="default" pill className="mt-4" onClick={() => setLoadAttempt(n => n + 1)}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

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
    try {
      await store.saveGroup(updated);
      setGroup(updated);
    } catch {
      setSaveError(SAVE_ERROR_MESSAGE);
    }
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
    // Let AddTransactionModal's own error UI handle failures here — it
    // already tracks a submitting/error state for this specific action.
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
    try {
      await store.saveGroup(updated);
      setGroup(updated);
      setSettleConfirmOpen(false);
    } catch {
      setSaveError(SAVE_ERROR_MESSAGE);
    }
  }

  async function handleStatusChange(settlementId: string, status: SettlementStatus) {
    if (!group) return;
    const wasAllCompleted = areAllSettlementsCompleted(group.settlements);
    const updatedSettlements = group.settlements.map(s =>
      s.id === settlementId ? { ...s, status } : s
    );
    const updated: Group = { ...group, settlements: updatedSettlements };
    try {
      await store.saveGroup(updated);
      setGroup(updated);
      if (!wasAllCompleted && areAllSettlementsCompleted(updatedSettlements)) {
        fireCelebrationConfetti();
      }
    } catch {
      setSaveError(SAVE_ERROR_MESSAGE);
    }
  }

  const locked = group.settledAt !== null;
  const hasTransactions = group.transactions.length > 0;
  const hasSettlements = group.settlements.length > 0;
  const fullySettled = areAllSettlementsCompleted(group.settlements);

  return (
    <div className="flex min-h-screen flex-col bg-white md:flex-row dark:bg-gray-900">
      <DashboardSidebar group={group} onExit={handleExit} />
      <main className="flex-1 p-4 md:p-8">
        {saveError && (
          <div className="mb-6 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
            <span>{saveError}</span>
            <button
              type="button"
              onClick={() => setSaveError(null)}
              aria-label="Dismiss"
              className="shrink-0 rounded font-medium hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              Dismiss
            </button>
          </div>
        )}

        {!locked && (
          <div className="mb-6 flex flex-wrap justify-end gap-3">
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
