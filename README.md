# Payments Splitter

A local-only expense splitter for a group trip, flat, or event. Create a group, get a
9-character code (`j6d-8gh-skd`), share it with the others so they can join from their
own device on the same network, add expenses as you go, split them equally / by exact
amounts / by percentage, then **Settle Up** to turn the trail of transactions into the
smallest possible list of "who pays who" payments.

No accounts, no cloud, no auth — everything lives in one small local server for the
lifetime of the event.

---

## What this is

- **Frontend:** React 19 + TypeScript, built with Vite, styled with Tailwind CSS v4 and
  [flowbite-react](https://flowbite-react.com/) components, routed with React Router.
- **Backend:** a small Express server backed by a JSON file on disk (via
  [`lowdb`](https://github.com/typicode/lowdb)) — just enough to let two people on two
  machines see the same group.
- **Testing:** Vitest for pure-logic unit tests, and Storybook (running real interaction
  tests in a headless Chromium browser via `@storybook/addon-vitest`) for every UI
  component and page.

The whole thing is designed to be spun up, used at a dinner or on a trip, and shut down —
not deployed anywhere.

---

## Logic and design choices

A few decisions shaped how this is built. They're documented here (and in code comments
next to the relevant logic) so the reasoning doesn't get lost.

### Why a backend at all, if it's "local-only"?

"Share the code so someone else running the app can join" only works if two browsers on
two machines can see the same data. A pure-frontend, localStorage-only build can't do
that. So there's a deliberately tiny Express + lowdb server (`server/`) — no database
engine, no auth, just a JSON file — that both the joiner and creator's browsers talk to
via Vite's dev proxy. Everyone on the same network/machine hits the same server and joins
with the code.

The storage layer is abstracted behind a `GroupStore` interface (`src/lib/store.ts`),
with both the real API-backed implementation and a pure-`localStorage` implementation
defined side by side. Swapping between them is a one-line change — the rest of the app
never talks to `fetch` or `localStorage` directly for group data.

Session identity (_"which group and name am I currently using?"_) is kept separately in
`localStorage`, regardless of which store backs the group data itself, so a page refresh
doesn't kick you back to the landing page.

### Money is always integer cents

Every amount is stored and calculated in integer cents (`amountCents`), never floats.
Floating-point dollars drift under repeated split/sum operations; integer cents don't.
Formatting to a currency string only happens at the very edge, via
`Intl.NumberFormat('en-NZ', { style: 'currency', currency: 'NZD' })`
(`src/lib/money.ts`) — NZD is hardcoded for this build, with a quiet footer note in the
sidebar ("All amounts in NZD") rather than a currency picker nobody asked for.

### Splitting and the cent-remainder rule

A transaction's split is one of three shapes (`src/lib/types.ts`):

```ts
type Split =
  | { type: 'equal' }
  | { type: 'exact'; values: Record<PersonId, number> } // cents
  | { type: 'percent'; values: Record<PersonId, number> }; // 0–100
```

Equal (and percentage) splits rarely divide evenly into whole cents. The rule
(`src/lib/split.ts`) is: divide as evenly as possible, then hand the leftover cents to
the first _N_ participants in `participantIds` order, one cent each, where _N_ is the
remainder. It's arbitrary but deterministic and simple, and it's the single place this
logic lives — the percentage split reuses the same remainder function so there's only
one rule to reason about, not two.

### Balances: credit the payer, debit every participant

Net balance per person = money they paid on others' behalf − their own share of what
others paid (`src/lib/balances.ts`). It's implemented by crediting the _full_ transaction
amount to the payer and debiting _every_ participant (including the payer) their own
computed share. Those two operations are mathematically equivalent to the textbook
definition, but doing it this way means the running total is zero-sum by construction —
there's no separate "does this balance?" check needed, the arithmetic guarantees it.

### Debt simplification: greedy min-cash-flow

Settling up doesn't just list every transaction's implied debt — it collapses the whole
group's net balances into the _smallest_ set of payments that clears everyone
(`src/lib/simplify.ts`). The algorithm: repeatedly find the person who owes the most and
the person who is owed the most, settle the smaller of the two amounts between them, and
repeat until every balance is zero. Each step fully clears at least one person's balance,
so this is guaranteed to produce at most _n − 1_ payments for _n_ people — never more
transfers than participants.

### Other decisions worth knowing about

- **Delete-on-hover, no editing.** Transactions can't be edited in place — hovering a row
  reveals a delete icon, and deleting is instant but reversible for a few seconds via an
  undo toast. A correction is "delete and re-add," which is simpler to reason about than
  a full edit flow, and the undo window is cheap insurance against a mis-click.
- **Members-only participant picker.** The only way to appear in a group's participant
  list is to join with the group code — the Add Transaction modal can't invite someone
  who isn't already a member, which keeps "who's in this group" unambiguous.
- **Settling locks the group.** Once "Yes, Settle Up" is confirmed, `settledAt` is set and
  the group becomes read-only history — no more transactions, no more editing. Getting
  every settlement status to "Completed" additionally fires a one-time confetti burst
  (skipped for `prefers-reduced-motion`) and shows a persistent "this group is archived"
  banner — locking and full settlement are tracked separately, since a group can be locked
  long before everyone's actually paid up.
- **Everything renders from _your_ perspective.** The transactions table doesn't show a
  neutral ledger — it shows "you owe" / "you are owed" from the current logged-in
  person's point of view (`src/lib/perspective.ts`), which is what people actually want
  to glance at.
- **Status is a trust-based, anyone-can-edit pill.** Payment status (Pending / In
  progress / Completed) has no owner — this is a small trust-based group tool, not a
  payments platform, so anyone in the group can flip anyone else's payment status.

---

## Running it locally

Requires Node.js and npm.

```bash
npm install
npm run dev
```

This starts **both** the Express API (port `3001`) and the Vite dev server (default
`5173`) together via `concurrently`. Open the URL Vite prints (something like
`http://localhost:5173`).

The dev server is exposed on your LAN (`host: true` in `vite.config.ts`), so a second
person can open `http://<your-machine's-LAN-IP>:5173` from their own laptop/phone on the
same network and join your group with the code — that's the whole point of the join-by-code
flow.

Group data is written to `server/db.json` — delete it (or just stop caring about it) once
the event is over; there's nothing else to clean up.

Other scripts:

| Command              | What it does                                                |
| -------------------- | ----------------------------------------------------------- |
| `npm run dev:client` | Vite dev server only (no API — group create/join will fail) |
| `npm run dev:server` | Express API only, with file-watch reload                    |
| `npm run build`      | Type-checks then builds a production bundle to `dist/`      |
| `npm run preview`    | Serves the production build locally                         |
| `npm run typecheck`  | `tsc -b --noEmit`                                           |
| `npm run lint`       | Oxlint/ESLint over the whole repo                           |
| `npm run format`     | Prettier, writes changes                                    |

---

## Running Storybook (browse every component state)

```bash
npm run storybook
```

Opens at `http://localhost:6006`. Every component and page in `src/` has a co-located
`ComponentName.stories.tsx` file (living in `src/components/ComponentName/` or
`src/pages/ComponentName/`) with a story per meaningfully different state — empty,
filled, error, loading, locked, settled, etc. Use the sidebar to jump straight to any
state without having to manually drive the app into it (e.g. you can open
**Pages → GroupPage → Fully Settled Shows The Archive Banner** directly, instead of
creating a group, adding transactions, settling up, and marking every payment complete
by hand).

Most stories also include a **play function** — an automated interaction script (typing,
clicking, asserting) that runs the moment you open the story, and whose steps are shown
step-by-step in Storybook's "Interactions" panel. That's the same code that runs as an
automated test (see below) — in Storybook it doubles as a scripted, replayable demo of
the flow.

`npm run build-storybook` builds a static Storybook site to `storybook-static/` if you
ever want to share it as a standalone artifact.

---

## Running the tests

There are two kinds of automated tests, both run through Vitest but as separate
**projects** (configured in `vite.config.ts`) because they need different environments —
pure-logic tests run in a lightweight DOM shim, component tests run in a real browser.

```bash
npm run test:unit       # pure logic — src/lib/**/*.test.ts, happy-dom, fast
npm run test:storybook  # every component/page story — real headless Chromium
```

`npm test` runs Vitest in interactive watch mode across everything, which is convenient
while developing but not recommended for a one-shot CI-style run — the two suites launch
different environments (one spins up a headless browser) and are more reliable run
separately, which is what the two scripts above do.

### Test coverage in detail

**76 unit tests across 13 files** (`src/lib/*.test.ts`) cover every pure function that
isn't UI — the stuff that's easy to get subtly wrong and easy to test exhaustively:

| File                         | Tests | Covers                                                                                    |
| ---------------------------- | :---: | ----------------------------------------------------------------------------------------- |
| `split.test.ts`              |  12   | Equal/exact/percent splitting, the cent-remainder rule, uneven divisions                  |
| `store.test.ts`              |  10   | `GroupStore` create/get/join/save behavior, duplicate-name rejection, session persistence |
| `groupCode.test.ts`          |   9   | Code generation, charset, format validation, typed-input masking                          |
| `money.test.ts`              |   7   | Cents ↔ dollar-string formatting and parsing, invalid input handling                      |
| `transactionSummary.test.ts` |   6   | The natural-language "Paid by X and split Y ($Z)" summary line for every split type       |
| `perspective.test.ts`        |   6   | "You owe" / "you are owed" reframing from any given person's point of view                |
| `theme.test.ts`              |   5   | Light/dark theme persistence and system-preference fallback                               |
| `balances.test.ts`           |   5   | Net balance computation across multiple transactions and participants                     |
| `simplify.test.ts`           |   4   | Greedy debt simplification — payment count, correctness, zero-balance edge cases          |
| `validation.test.ts`         |   4   | Name/format validation rules                                                              |
| `groupExport.test.ts`        |   3   | Save Group JSON export filename/shape                                                     |
| `settlements.test.ts`        |   3   | "Are all settlements completed?" logic that gates the archive banner                      |
| `transactionCopy.test.ts`    |   2   | Row copy ("Dinner — paid by you" vs "Dinner from Alex")                                   |

**94 Storybook interaction tests across 20 story files** cover every component and page,
exercising realistic flows end-to-end in a real browser rather than just checking that
things render:

| Story file                                                                                                | Stories | Covers                                                                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------- | :-----: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GroupPage.stories.tsx`                                                                                   |   11    | Full dashboard: loading, empty state, locked/settled/fully-settled states, load failure + retry, session mismatch redirect, adding a transaction end-to-end, settling up, marking the last payment complete to trigger the archive banner, exiting |
| `AddTransactionModal.stories.tsx`                                                                         |    9    | Empty/valid form states, participant/payer selection, exact-amount and percentage split entry, cancel, confirm payload shape, save-failure error handling                                                                                          |
| `ParticipantChipInput.stories.tsx`                                                                        |    9    | Empty/filled states, filtering, no-match state, click-to-add, keyboard add, chip removal (click and backspace), clear-all                                                                                                                          |
| `SplitOptionsPanel.stories.tsx`                                                                           |    9    | All three split modes, live remainder/total calculation, switching between modes, close                                                                                                                                                            |
| `TransactionsTable.stories.tsx`                                                                           |    7    | Perspective rendering (yours vs. someone else's), empty state, locked/read-only state, delete + undo toast, undo restoring the row, deletion committing after the undo window expires                                                              |
| `JoinGroupForm.stories.tsx`                                                                               |    7    | Validation errors, group-not-found, duplicate-name, network failure, successful join + navigation                                                                                                                                                  |
| `CreateGroupForm.stories.tsx`                                                                             |    6    | Validation errors, network failure, the code-reveal modal, continuing into the group                                                                                                                                                               |
| `DashboardSidebar.stories.tsx`                                                                            |    5    | Group info, collapsing the People list, copying the code, Save Group download, Exit                                                                                                                                                                |
| `StatusPill.stories.tsx`                                                                                  |    5    | All three statuses, opening the picker, selecting a new status                                                                                                                                                                                     |
| `ClearableTextInput.stories.tsx`                                                                          |    5    | Empty/filled/error states, typing, clearing                                                                                                                                                                                                        |
| `PaymentBalancesTable.stories.tsx`                                                                        |    3    | Pending/in-progress/all-completed states, changing a status                                                                                                                                                                                        |
| `CodeRevealModal.stories.tsx`                                                                             |    3    | Display, copy-to-clipboard                                                                                                                                                                                                                         |
| `SettleUpConfirmModal.stories.tsx`                                                                        |    3    | Confirm, cancel                                                                                                                                                                                                                                    |
| `ThemeToggle.stories.tsx`                                                                                 |    3    | Light/dark toggling, persistence                                                                                                                                                                                                                   |
| `App.stories.tsx`                                                                                         |    2    | End-to-end router + session + store wiring at both the landing route and a live group route                                                                                                                                                        |
| `LandingPage.stories.tsx`                                                                                 |    2    | Default tab, switching tabs                                                                                                                                                                                                                        |
| `HexBackground.stories.tsx`                                                                               |    2    | Light/dark background rendering                                                                                                                                                                                                                    |
| `EmptyTransactions.stories.tsx`, `EmptyTransactionsIllustration.stories.tsx`, `ArchiveBanner.stories.tsx` | 1 each  | Presentational-only states                                                                                                                                                                                                                         |

---

## Questions

### 1. What was your workflow? / What tools did you use?

#### **Editor/tooling**

VS Code, with Claude Code doing most of the actual typing. Figma for
the design screens.

#### **Design input**

The brief itself was text-only — no screens were provided. I already
had an old Figma file for an unrelated project (a questions/icebreaker game) sitting
around, and its screens happened to have roughly the right shape (a landing flow, a
dashboard, a modal-driven "add a thing" interaction). I spent about half an hour in
Figma reworking it into a payment-splitter flow — landing page, dashboard, add-transaction
modal, split options, settle-up — then exported it as 2x PNGs into `design/` as
reference for the build plan. So the 21 screens in that folder aren't part of the brief;
they're a self-authored spec I produced quickly by adapting existing work rather than
designing from a blank canvas.

#### **Stack**

React 19 + TypeScript + Vite, Tailwind v4 + flowbite-react for components,
React Router, a small Express + lowdb server for the backend.

#### **Quality tooling set up from the start**

ESLint + Prettier + Husky/lint-staged
(pre-commit) and `npm audit` (pre-push), a GitHub Actions workflow running
format/lint/typecheck on every push and PR, Vitest for unit tests, and Storybook with
`@storybook/addon-vitest` for real-browser component/interaction tests.

#### **Git / Version control**

Small, sequential commits roughly following the phases below
(scaffolding → design assets → pure logic → pages → backend → accessibility/dark mode →
tests → docs), all on `main` — this was a solo, single-branch build rather than a
PR-per-feature workflow.

### 2. Walk us through how you approached the task (including any AI tools and how you used them)

I used Claude Code as the primary build tool, but treated it as an implementer executing
a plan I'd shaped, not as something I handed the brief to and walked away from. Roughly:

1. **Adapted an old Figma file into the design screens, then turned those + the brief into a written spec**

(`payments-splitter-build-plan.md`) before any code. The brief only gave me the text above — no designs — so I reused a Figma file from an unrelated old project, reworked it for this flow in about half an hour, and treated the result as my own spec to build against rather than something handed to me. From there I extracted numbered requirements from the screens, and explicitly worked through the one architectural fork the brief forces: can two people on two machines see the same group without _something_ shared between them? That ruled out a pure-`localStorage` build and led to the "light Express - lowdb backend behind Vite's dev proxy" decision, documented with the rejected alternative in the plan and again in the README's "Logic and design choices" section.

2. **Made the product calls myself, up front, and recorded them in a decisions log**

   (primary colour, delete-on-hover instead of editing, members-only participant picker,
   hardcoded NZD, confetti + archive banner on full settlement) — rather than letting
   these get decided ad hoc mid-implementation, or leaving them for the AI to invent
   silently. Smaller mechanical choices (group-code charset, poll interval, undo-toast
   duration) I explicitly left for Claude Code to pick sensibly during the build, since
   they don't change behaviour anyone would notice.

3. **Had the pure logic and its tests written first, before any UI**

Money handling, split calculation, balance computation, debt simplification — since that's the code most likely to be subtly wrong and cheapest to get right in isolation. The rest of the build (landing page, dashboard shell, add-transaction modal, settle-up, backend wiring, then polish: accessibility, dark mode, styling fixes) followed in the phased order laid out in the build plan, each phase as its own commit.

4. **Used Storybook + play-function tests as a way to review UI work without me having to manually drive the app into every state**

   (empty, locked, settled, error, etc.) — I'd check a story's rendered result and interaction trace rather than clicking through the whole app by hand for every change.

5. **Reviewed and steered rather than accepting output wholesale**

   e.g. the split
   remainder rule, the "credit payer / debit every participant" balance formulation, and
   the greedy min-cash-flow simplification are all documented with the reasoning in the
   README precisely because I pushed for the _why_ to be written down next to the code,
   not just the _what_.

### 3. What assumptions did you make, given the brief was vague?

- **Scope is a single live event, not a persisted product.**

  No accounts, no login, no
  group history/list — you create or join one group, use it for the event, and the app is
  done. This shaped almost everything else (no auth, trust-based status editing, one
  currency).

- **"Share the code" implies real cross-device joining**

  Not just "the same browser
  remembers the code" — this is why a backend exists at all despite "local-only" framing.

- **Trust over enforcement.**

  Nobody logs in, so I assumed it's fine for anyone in the
  group to edit anyone's payment status or delete a transaction — this is a tool for
  people who already trust each other at a dinner table, not a payments platform needing
  authorization checks.

- **Corrections don't need a full edit flow.**

  I assumed delete-and-re-add is an acceptable substitute for editing a transaction in place, given the brief didn't call out editing and I only designed a delete affordance into the screens I made.

- **One currency, chosen arbitrarily (NZD)**

  Rather than building a currency picker
  nobody asked for — the brief never mentioned multi-currency, so I treated it as
  out-of-scope rather than a gap to fill defensively.

- **"Smallest possible list of payments" means greedy min-cash-flow is good enough**

  Not a requirement for the mathematically optimal minimum (which is NP-hard in general) — the
  greedy approach guarantees ≤ n−1 payments and is simple enough to reason about and test
  exhaustively, which felt like the right trade for a small trusted-group tool.

- **Settling is a one-way, permanent lock**

  Not a draft state you can reopen — the brief's
  "you will not be able to go and change it" language was taken literally.

- **My own design screens became the scope boundary, once drawn.**

  The brief left layout
  and flow entirely open, so once I'd sketched screens for it (in the half hour of Figma
  work above) I treated them as the spec and built to them, rather than letting scope
  creep back in during implementation — e.g. no receipt photos, no per-transaction notes,
  no reminders, none of which the brief asked for and none of which I'd drawn.

### 4. If you had another day, what would you add or improve?

- **UI clean up**

  A bunch of small tidy-ups around the app, things like button padding, margin, text size, modal paddings, the z-axis of the status picker. and many more.

- **Real-time sync instead of 3-second polling**

  (`GroupPage.tsx`) — fine for a couple of
  people at a table, but websockets (or SSE) would remove the lag and the wasted requests,
  and would let me handle concurrent edits more thoughtfully instead of relying on
  last-write-wins.

- **Transaction editing.**

  Delete-and-re-add is a reasonable v1 trade-off but a real edit
  flow (reusing the Add Transaction modal pre-filled) is the most obvious missing
  convenience feature.

- **Wire the test suites into CI.**

  The GitHub Actions workflow currently runs
  format/lint/typecheck only — `test:unit` and `test:storybook` should run there too;
  right now a regression could merge as long as it type-checks.

- **A lightweight optimistic-locking or conflict indicator**

  For concurrent edits from two
  devices, instead of silently trusting whichever poll lands last.

- **Multi-currency support**

  If real usage showed it mattered — the `money.ts`
  abstraction already isolates formatting, so this wouldn't require touching the split/
  balance math.

- **A proper mobile pass**

  the layouts were built against the provided desktop-oriented
  screens; I'd want to actually test on a phone (the realistic device for "add an expense
  at dinner") rather than just responsive breakpoints in a resized browser.

- **Deployment story.**

  Right now this is deliberately spin-up/shut-down-only, which was
  the right scope for the brief, but a real "share a link, no laptop required" version
  would need actual hosting and a real database instead of a JSON file on someone's
  machine.

- **An accessibility pass with real assistive tech**

  Not just `prefers-reduced-motion`
  and the axe checks Storybook runs automatically, screen-reader testing of the modal
  flows and the chip combobox in particular, since custom components are exactly where a11y
  regressions hide.
