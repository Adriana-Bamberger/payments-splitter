import { Card } from 'flowbite-react';
import { EmptyTransactionsIllustration } from '../EmptyTransactionsIllustration';

export function EmptyTransactions() {
  return (
    <Card className="w-full">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">Transactions</h2>
      <p className="text-gray-500 dark:text-gray-400">
        Click the Add Transaction button to get started
      </p>
      <div className="flex justify-center py-6">
        <EmptyTransactionsIllustration />
      </div>
    </Card>
  );
}
