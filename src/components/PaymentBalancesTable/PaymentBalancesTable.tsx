import {
  Card,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from 'flowbite-react';
import { useMemo } from 'react';
import { formatCents } from '../../lib/money';
import type { Person, Settlement, SettlementStatus } from '../../lib/types';
import { StatusPill } from '../StatusPill';

type PaymentBalancesTableProps = {
  settlements: Settlement[];
  people: Person[];
  onStatusChange: (settlementId: string, status: SettlementStatus) => void;
};

// R22/R24: the simplified debt list, rendered above the Transactions table.
export function PaymentBalancesTable({
  settlements,
  people,
  onStatusChange,
}: PaymentBalancesTableProps) {
  const peopleById = useMemo(() => Object.fromEntries(people.map(p => [p.id, p])), [people]);

  return (
    <Card className="mb-6 w-full">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">Payment Balances</h2>
      <div className="overflow-x-auto">
        <Table striped>
          <TableHead>
            <TableRow>
              <TableHeadCell>Details</TableHeadCell>
              <TableHeadCell>Amount</TableHeadCell>
              <TableHeadCell>Status</TableHeadCell>
            </TableRow>
          </TableHead>
          <TableBody className="divide-y divide-gray-100 dark:divide-gray-700">
            {settlements.map(settlement => (
              <TableRow key={settlement.id}>
                <TableCell className="text-gray-900 dark:text-white">
                  <span className="font-semibold">
                    {peopleById[settlement.fromId]?.name ?? 'someone who left'}
                  </span>{' '}
                  to pay{' '}
                  <span className="font-semibold">
                    {peopleById[settlement.toId]?.name ?? 'someone who left'}
                  </span>
                </TableCell>
                <TableCell>{formatCents(settlement.amountCents)}</TableCell>
                <TableCell>
                  <StatusPill
                    status={settlement.status}
                    onChange={status => onStatusChange(settlement.id, status)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
