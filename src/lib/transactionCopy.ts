// Design note (§5.7): "Dinner from [Name]" reads oddly when [Name] is you.
// One rule, reused everywhere a transaction's details are rendered.
export function formatTransactionDetails(
  description: string,
  payerName: string,
  isCurrentUserPayer: boolean
): string {
  return isCurrentUserPayer ? `${description} — paid by you` : `${description} from ${payerName}`;
}
