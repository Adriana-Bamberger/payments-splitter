# Payments Splitter — Requirements & Build Plan

A local-only expense splitter. Create a group, get a 9-character code (`j6d-8gh-skd`), share the code so others running the app can join, add expenses, split them equally / by exact amounts / by percentage, then settle up with simplified debts.

Stack: **React + Vite + Tailwind CSS + Flowbite (flowbite-react)**.

**Confirmed decisions:** Option B light backend · delete-on-hover only, no transaction editing · members-only participant picker · NZD hardcoded (sidebar footer note) · confetti + archive banner when fully settled · **primary colour `#BB3055`** (replaces all blues).

---

## 1. Architecture decision — the one thing to settle first

"Share the code with someone else running it" is the only requirement that forces a choice, because two people on two machines can't see the same group without _something_ shared between them.

**Option A — Pure frontend (localStorage + export/import)**

- All groups live in the browser's localStorage, keyed by group code.
- "Join a group" works if the group exists in _that browser_ — so multiple people can use the app on one machine by joining under different names, which is honestly how a bill-split at the table often works.
- The **Save Group** button in your design becomes the sharing mechanism: it exports the group as a JSON file, which someone else can import (add a small "Import group" affordance on the landing page).
- Zero backend, zero setup beyond `npm run dev`.
- Limitation: no live join-by-code across machines.

**Option B — Light backend (recommended)**

- A single ~100-line Express server with a JSON file as the "database" (via `lowdb`). Endpoints: create group, get group by code, update group. The React app talks to it via Vite's dev proxy.
- Join-by-code works exactly as your landing page implies: anyone on the same network (or same machine) running the app hits the same server and joins with the code.
- Run both with one command using `concurrently` (`npm run dev` starts server + Vite).
- Still trivially local — no auth, no hosting, one extra file.

**✅ Decision: Option B** — join-by-code is the heart of the landing page design and Option A quietly breaks that promise. Keep localStorage as a cache of "which group/name am I currently in" so refreshes don't kick you out. Save Group stays as a JSON export for backup.

_(Sync note for Option B: polling the group endpoint every few seconds is plenty for a fun local project — no websockets needed.)_

---

## 2. Functional requirements

### 2.1 Landing page (Screens 1–2)

- **R1.** Two tabs: _Join a group_ and _Create a group_. Active tab underlined in primary blue.
- **R2.** Join: name (first + last) + 9-character group code, format `xxx-xxx-xxx` (lowercase alphanumeric). Helper text shows the expected format. Auto-insert dashes as the user types; validate format + existence on submit.
- **R3.** Create: name + group name. On submit, generate a unique 9-char code and show it to the creator (they need it to share — add a small "code created, copy it" moment; your screens don't show this yet, see design notes).
- **R4.** Inputs have leading icons and a clear (×) button.
- **R5.** Joining adds the person to the group's People list; names are unique within a group (reject or auto-suffix duplicates).

### 2.2 Group dashboard (Screens 3–4, 16–17)

- **R6.** Sidebar: group name (with logo mark), collapsible **People** section listing all members, divider, **Save Group** (export JSON), **Exit** (return to landing, clear current session).
- **R7.** Empty state: illustration + "Click the Add Transaction button to get started."
- **R8.** Transactions table: Details ("Dinner from **[Name]**"), _You owe_ column, _You are owed_ column — everything rendered from the current user's perspective. Column headers show running totals ("You owe $[total]").
- **R9.** Zebra-striped rows. A transaction appears in _You owe_ if someone else paid and you're a participant; in _You are owed_ if you paid for others. Transactions you're not part of show no amount in either column (or are shown muted — decide during build).
- **R10.** **Settle Up** button appears only once there's at least one transaction (per screens 16–17).
- **R10a.** **Delete on hover, no editing:** hovering a transaction row reveals a trash icon at the row's right edge; clicking it deletes the transaction immediately (with a brief undo toast — cheap insurance against fat-fingers, no confirm dialog). Corrections are made by deleting + re-adding. Hidden/disabled once the group is settled.
- **R10b.** **Currency:** all amounts are NZD, formatted via `Intl.NumberFormat("en-NZ", { style: "currency", currency: "NZD" })`. A muted footer note at the bottom of the sidebar reads: _"All amounts in NZD"_.

### 2.3 Add Transaction modal (Screens 5–15)

- **R11.** Fields: participants ("With **you** and:"), description, amount.
- **R12.** Participant input is a tag/chip combobox: type to filter existing group members (autocomplete dropdown, screen 6), Enter/click to add as a chip, × to remove. **Members only** — a query matching nobody shows a quiet "No one in this group matches" line; people can only enter a group by joining with the code.
- **R13.** Natural-language summary line: _"Paid by [you] and split [equally]. ($XX.XX/person)"_ — the two bracketed tokens are interactive (dashed-outline pill style).
- **R14.** _Paid by_ opens a dropdown of all participants incl. you (screen 9, "Choose Payer").
- **R15.** _Split_ opens the **Choose split options** panel (screens 11–15), a second card beside the modal with three radio options:
  - **Split by exact amounts** — per-participant $ inputs, live Total + "$X.XX left" remainder; Confirm disabled until remainder is $0.00.
  - **Split by percentages** — per-participant % inputs, live total + "% left"; must equal 100%. _(This covers the "% or shares" requirement — a shares mode can be added later as a fourth radio if wanted: integer shares, amount split pro-rata.)_
  - **Split equally** — read-only preview of each person's share.
- **R16.** The summary line reflects the choice: "split equally ($50.00/person)", "split exactly ($80 – $20)", "split by percentage (20% + 80%)".
- **R17.** Confirm is disabled (muted style, screens 11/13) until the form is valid: ≥1 other participant, description non-empty, amount > 0, split adds up.
- **R18.** Equal splits with cent remainders: distribute the extra cents deterministically (e.g. payer absorbs, or first N participants get +$0.01) — pick one and document it in code.
- **R19.** Cancel / × closes without saving.

### 2.4 Settle Up (Screens 18–21)

- **R20.** Clicking Settle Up opens a confirmation: _"Are you sure? Have you added all the transactions for this group? You will not be able to go and change it."_ Cancel (outline) / **Yes, Settle Up** (primary).
- **R21.** Confirming **locks the group**: Add Transaction and Settle Up are removed/disabled; the transaction table becomes read-only history.
- **R22.** The app computes net balances and runs **debt simplification**, producing the minimal-ish payment list shown in **Payment Balances**: "[Name] to pay [Name] — $X — Status".
- **R23.** Status is a pill with three values — Pending (grey), In progress (blue), Completed (green) — editable via a dropdown on click (screen 20). Anyone in the group can update status (it's a trust-based fun app).
- **R24.** Payment Balances renders above the (read-only) Transactions table.
- **R24a.** **All settled end state:** when the last settlement flips to Completed, fire a one-time confetti burst (`canvas-confetti`, respect `prefers-reduced-motion` by skipping it) and show a persistent archive banner above Payment Balances: _"All settled — this group is archived 🎉"_. The group stays viewable read-only.

### 2.5 Balances & algorithm

- **R25.** Net balance per person = Σ(amounts paid on behalf of others) − Σ(own shares of others' payments).
- **R26.** Simplification: greedy min-cash-flow — repeatedly match the largest debtor with the largest creditor, settle min(|debit|, credit), repeat until all nets are ~0 (guarantees ≤ n−1 payments). All arithmetic in **integer cents** to avoid float drift.

### 2.6 Persistence

- **R27.** Option B: group state lives in the server's JSON file; client keeps `{currentGroupCode, currentUserName}` in localStorage to survive refresh. Option A: full group objects in localStorage.
- **R28.** **Save Group** downloads the group as `groupname-j6d8ghskd.json` regardless of option — nice backup/share artifact.

---

## 3. Data model

```ts
type Person = { id: string; name: string };

type Split =
  | { type: 'equal' }
  | { type: 'exact'; values: Record<PersonId, number> } // cents
  | { type: 'percent'; values: Record<PersonId, number> }; // 0–100

type Transaction = {
  id: string;
  description: string;
  amountCents: number;
  payerId: string;
  participantIds: string[]; // includes payer
  split: Split;
  createdAt: string;
};

type Settlement = {
  id: string;
  fromId: string;
  toId: string;
  amountCents: number;
  status: 'pending' | 'in_progress' | 'completed';
};

type Group = {
  code: string; // "j6d-8gh-skd"
  name: string;
  people: Person[];
  transactions: Transaction[];
  settledAt: string | null; // non-null = locked
  settlements: Settlement[];
};
```

---

## 4. Component inventory → Flowbite mapping

| Design element                  | Component                                                 | Flowbite?                                                              |
| ------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------- |
| Landing card + tabs             | `Card`, `Tabs` (underline style)                          | ✅ Tabs.Item matches the underline pattern                             |
| Text inputs w/ icon + clear     | `TextInput` + `icon` prop                                 | ✅ (clear-× is a small custom addon)                                   |
| Primary buttons                 | `Button` themed to `primary` (#BB3055) pill               | ✅ (`rounded-full` + custom theme)                                     |
| Sidebar                         | `Sidebar` + `Sidebar.Collapse` for People                 | ✅                                                                     |
| Transactions table              | `Table` (striped)                                         | ✅                                                                     |
| Add Transaction modal           | `Modal`                                                   | ✅                                                                     |
| Participant chip combobox       | **Custom** (chips + filtered dropdown)                    | ⚠️ Flowbite has no tag-input — build it; it's the biggest custom piece |
| Inline "paid by / split" tokens | **Custom** dashed-pill buttons + `Dropdown`               | ⚠️ token styling custom, dropdown ✅                                   |
| Choose split options panel      | `Modal` (second, side-by-side on desktop) + `Radio` cards | ✅ radios; the two-panel layout is custom flex                         |
| Status pills + picker           | `Badge` (gray/blue/green) + `Dropdown`                    | ✅                                                                     |
| Are-you-sure dialog             | `Modal size="sm"`                                         | ✅                                                                     |
| Empty state illustration        | inline SVG                                                | custom asset                                                           |

---

## 5. Design tidy-up notes (small, worth fixing during build)

Your design is already disciplined — one accent colour, quiet neutrals, generous card padding, a nice natural-language signature element in the transaction modal. Tidy-ups:

1. **CTA label bug:** the landing button says **"Read more →"** on both tabs but clearly submits the form. Per write-what-it-does: **"Join group →"** / **"Create group →"** matching the active tab.
2. **New primary colour: `#BB3055`** (replaces _all_ blues in the design — buttons, active tab, links, sidebar accents, chip outlines, focus rings, the empty-state illustration accents). White text on `#BB3055` is ~5.7:1 contrast, so it works as a button fill. Encode it as the full `primary` scale in `tailwind.config.js` so Flowbite inherits it:

   ```js
   primary: {
     50:  "#FCF3F6", 100: "#F9E3EA", 200: "#F2C2D0",
     300: "#E695AB", 400: "#D45E7F", 500: "#BB3055",
     600: "#A62448", 700: "#8A1D3B", 800: "#721A32",
     900: "#611A2D", 950: "#3A0D1A",
   }
   ```

   Disabled/"modal open behind" states use `primary-300`-ish tints (matching the lightened treatment already in the screens). Keep the **status pills semantic and independent of brand** — grey Pending, blue In progress, green Completed — so they read as _state_, not _actions_; with a raspberry primary they'll no longer compete with buttons, which is an improvement over the all-blue version.

3. **Icon semantics:** the group-code input uses a calendar icon — a hash/key icon says "code" better. Keep the QR-ish icon for Join, ⊕ for Create as you have.
4. **Typo:** "Payment **Ballances**" → "Balances".
5. **Missing moment: code reveal.** After creating a group, the creator needs to see + copy the code — add a small success panel or a copy-chip next to the group name in the sidebar. Without it the share-by-code loop can't start.
6. **Consistent disabled state:** you already use the lightened-blue disabled treatment when a modal is open and on incomplete forms (screens 11/13) — codify it as the `disabled:` variant of the one primary colour rather than a second blue.
7. **[Name] perspective:** transaction rows read "Dinner from [Name]" — for rows where _you_ paid, "Dinner from you" reads oddly; suggest "Dinner — paid by you" or "Dinner for [others]". Decide the copy rule once and reuse it.

Nothing here changes the layout — it's all token- and copy-level, which Tailwind config + shared components absorb naturally.

---

## 6. Build plan (phased)

**Phase 0 — Repo & scaffolding (~30 min)**
Vite React template, Tailwind, flowbite-react; set `primary` colour + Inter font in `tailwind.config`; folder layout (`components/`, `lib/`, `server/` if Option B); ESLint/Prettier.

**Phase 1 — Data layer & algorithms (pure functions, no UI)**
`lib/money.ts` (cents math, formatting), `lib/split.ts` (equal/exact/percent share computation incl. remainder rule), `lib/balances.ts` (net balances), `lib/simplify.ts` (greedy settlement). These are trivially unit-testable — do them first so the UI is just wiring. Plus `lib/store.ts` abstraction so localStorage vs API is swappable (this defers the Option A/B decision cost).

**Phase 2 — Landing page**
Tabs, forms, validation, code generation/format masking, create → dashboard, join → dashboard, error states (bad code, duplicate name).

**Phase 3 — Dashboard shell**
Sidebar (People collapse, Save Group export, Exit), header buttons, empty state, transactions table rendering from the current user's perspective.

**Phase 4 — Add Transaction**
Modal, chip combobox, payer dropdown, split-options panel with the three modes and live validation, natural-language summary line, confirm → table updates.

**Phase 5 — Settle Up**
Confirmation dialog, group locking, simplification run, Payment Balances table, status pill editing.

**Phase 6 — Persistence & multi-user**
Option B: Express + lowdb server, endpoints, polling refresh, `concurrently` script. (Option A: import-group flow on landing.)

**Phase 7 — Polish**
Design tidy-ups from §5, keyboard focus states, responsive pass, cent-remainder edge cases, empty/error copy.

---

## 7. Decisions log

| Question                            | Decision                                                           |
| ----------------------------------- | ------------------------------------------------------------------ |
| Sharing architecture                | **Option B** — light Express + lowdb backend, join-by-code         |
| Transaction changes                 | **Delete on hover only** (undo toast), no editing                  |
| Adding people via transaction modal | **Members only** — join by code is the only way in                 |
| Currency                            | **NZD, hardcoded**; sidebar footer note "All amounts in NZD"       |
| Fully-settled end state             | **Confetti + persistent archive banner**, group read-only          |
| Primary colour                      | **`#BB3055`** everywhere blue appeared; status pills stay semantic |

**Micro-decisions safely left to build time** (Claude Code can just pick sensibly): group-code charset (suggest lowercase a–z + 2–9, dropping ambiguous `l/o/0/1`), server port (e.g. 3001 behind Vite proxy), polling interval (~3s), undo-toast duration (~5s), and the cent-remainder rule from R18.
