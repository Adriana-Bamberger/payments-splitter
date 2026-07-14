export type PersonId = string;

export type Person = { id: PersonId; name: string };

export type Split =
  | { type: 'equal' }
  | { type: 'exact'; values: Record<PersonId, number> } // cents
  | { type: 'percent'; values: Record<PersonId, number> }; // 0–100

export type Transaction = {
  id: string;
  description: string;
  amountCents: number;
  payerId: PersonId;
  participantIds: PersonId[]; // includes payer
  split: Split;
  createdAt: string;
};

export type SettlementStatus = 'pending' | 'in_progress' | 'completed';

export type Settlement = {
  id: string;
  fromId: PersonId;
  toId: PersonId;
  amountCents: number;
  status: SettlementStatus;
};

export type Group = {
  code: string; // "j6d-8gh-skd"
  name: string;
  people: Person[];
  transactions: Transaction[];
  settledAt: string | null; // non-null = locked
  settlements: Settlement[];
};
