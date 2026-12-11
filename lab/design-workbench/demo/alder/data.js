/* data.js -- Alder's fixtures. Alder is a made-up payment approvals product
   and Halden Manufacturing a made-up company; every vendor, person, invoice,
   and bank below is synthetic. Nothing here is a client's data.

   ONE DATE. The demo clock is fixed at TODAY, so "due in 2 days" reads the
   same on every visit and a journey replays the same way twice.

   DATASETS ARE FUNCTIONS OF A NAME. dataset('large') builds 480 payments
   from a seeded generator; dataset('long') swaps in the longest strings a
   real ledger produces. The Scenario Simulator picks one by name; nothing
   in a view knows which it got. */

export const TODAY = '2026-12-08';

export const USERS = {
  approver: { id: 'u-priya', name: 'Priya Raman', title: 'Accounts payable manager', role: 'approver', limit: 25000 },
  viewer: { id: 'u-sam', name: 'Sam Ortiz', title: 'Accounts payable analyst', role: 'viewer', limit: 0 },
};

export const CONTROLLER = 'Dana Whitfield, controller';

/* What a flag means, in the words a reviewer reads. `check` is the thing to
   do about it; the decision-focused alternative leads with it. */
export const FLAGS = {
  bank_changed: {
    label: 'Bank details changed',
    short: 'Bank changed',
    why: 'The vendor’s bank account changed 3 days before this payment was submitted.',
    check: 'Call the vendor on a number already on file and confirm the new account.',
    blocks: true,
  },
  duplicate: {
    label: 'Possible duplicate',
    short: 'Duplicate?',
    why: 'Same vendor, invoice number, and amount as a payment that already went out.',
    check: 'Compare the two invoices. If they match, reject this one.',
  },
  over_limit: {
    label: 'Over your approval limit',
    short: 'Over limit',
    why: 'The amount is above your $25,000 limit, so your approval sends it to the controller.',
    check: 'Review it as usual. A second approver decides after you.',
  },
  amount_mismatch: {
    label: 'Invoice differs from purchase order',
    short: 'PO mismatch',
    why: 'The invoice total is more than the purchase order allows.',
    check: 'Ask the submitter for the change order, or request a corrected invoice.',
  },
  new_vendor: {
    label: 'First payment to this vendor',
    short: 'New vendor',
    why: 'This vendor was added on Nov 30 and has never been paid.',
    check: 'Confirm the vendor record was set up from a signed W-9.',
  },
  resubmitted: {
    label: 'Resubmitted after your request',
    short: 'Resubmitted',
    why: 'You asked for changes on Dec 2. The submitter sent it back on Dec 7.',
    check: 'Read the submitter’s reply before deciding.',
  },
};

export const REJECT_REASONS = [
  ['duplicate', 'Duplicate payment'],
  ['wrong_amount', 'Wrong amount'],
  ['wrong_vendor', 'Wrong vendor or bank details'],
  ['not_authorized', 'Purchase was not authorized'],
  ['other', 'Something else'],
];

const base = [
  {
    id: 'PAY-2041', vendor: 'Kessler Fastener Supply', invoice: 'INV-88213', amount: 18450, due: '2026-12-10',
    submittedBy: 'Marcus Bell', submittedAt: '2026-12-04', po: 'PO-5521', poAmount: 18450,
    memo: 'Q4 restock of M8 and M10 hardware for line 3.',
    flags: ['bank_changed'],
    bank: { from: 'First Prairie Bank •••• 4821', to: 'Coastline Federal •••• 7730', changedOn: '2026-12-01', via: 'vendor portal' },
    lines: [['M8 hex bolts, zinc, 5,000 ct', 7200], ['M10 flange nuts, 5,000 ct', 6450], ['Thread locker, 24 cases', 4800]],
  },
  {
    id: 'PAY-2042', vendor: 'Brightline Freight', invoice: 'INV-10477', amount: 6212.4, due: '2026-12-12',
    submittedBy: 'Elena Park', submittedAt: '2026-12-05', po: 'PO-5498', poAmount: 6212.4,
    memo: 'November outbound freight, lanes 4 and 7.',
    flags: ['duplicate'],
    duplicateOf: { id: 'PAY-2017', paidOn: '2026-11-21', invoice: 'INV-10477', amount: 6212.4 },
    lines: [['Lane 4, 11 loads', 3410.2], ['Lane 7, 9 loads', 2802.2]],
  },
  {
    id: 'PAY-2043', vendor: 'Orrin Machine Works', invoice: 'INV-3391', amount: 48900, due: '2026-12-15',
    submittedBy: 'Marcus Bell', submittedAt: '2026-12-05', po: 'PO-5440', poAmount: 48900,
    memo: 'Spindle rebuild, press 2. Second of two milestone payments.',
    flags: ['over_limit'],
    lines: [['Spindle rebuild, milestone 2', 46400], ['Freight and rigging', 2500]],
  },
  {
    id: 'PAY-2044', vendor: 'Tamarack Packaging', invoice: 'INV-7720', amount: 3180, due: '2026-12-11',
    submittedBy: 'Elena Park', submittedAt: '2026-12-06', po: 'PO-5530', poAmount: 3180,
    memo: 'Corrugated cartons, December.', flags: [],
    lines: [['Cartons, 12 x 10 x 8, 6,000 ct', 3180]],
  },
  {
    id: 'PAY-2045', vendor: 'Lumen Office Supply', invoice: 'INV-55102', amount: 842.17, due: '2026-12-18',
    submittedBy: 'Jo Lindqvist', submittedAt: '2026-12-06', po: 'PO-5533', poAmount: 842.17,
    memo: 'Toner and paper, front office.', flags: [],
    lines: [['Toner, 6 cartridges', 611.94], ['Paper, 10 cases', 230.23]],
  },
  {
    id: 'PAY-2046', vendor: 'Castell Industrial Gas', invoice: 'INV-2291', amount: 12075, due: '2026-12-09',
    submittedBy: 'Marcus Bell', submittedAt: '2026-12-03', po: 'PO-5507', poAmount: 11500,
    memo: 'Argon and CO2 bulk delivery.', flags: ['amount_mismatch'],
    lines: [['Argon, bulk', 7900], ['CO2, bulk', 3600], ['Hazmat delivery surcharge', 575]],
  },
  {
    id: 'PAY-2047', vendor: 'Fennick Calibration', invoice: 'INV-019', amount: 2400, due: '2026-12-22',
    submittedBy: 'Jo Lindqvist', submittedAt: '2026-12-07', po: 'PO-5541', poAmount: 2400,
    memo: 'Annual gauge calibration.', flags: ['new_vendor'],
    lines: [['Calibration, 48 gauges', 2400]],
  },
  {
    id: 'PAY-2048', vendor: 'Greywater Utilities', invoice: 'INV-120833', amount: 9640.55, due: '2026-12-16',
    submittedBy: 'Elena Park', submittedAt: '2026-12-07', po: 'PO-5390', poAmount: 9640.55,
    memo: 'November water and sewer, plant 1.', flags: [],
    lines: [['Water', 5811.3], ['Sewer', 3829.25]],
  },
  {
    id: 'PAY-2049', vendor: 'Sable Tooling', invoice: 'INV-4410', amount: 1265, due: '2026-12-19',
    submittedBy: 'Jo Lindqvist', submittedAt: '2026-12-07', po: 'PO-5538', poAmount: 1265,
    memo: 'Carbide inserts.', flags: [],
    lines: [['Carbide inserts, 50 ct', 1265]],
  },
];

const decided = [
  { id: 'PAY-2038', vendor: 'Halvorsen Steel', invoice: 'INV-6120', amount: 21300, due: '2026-12-05', submittedBy: 'Marcus Bell', submittedAt: '2026-12-01', po: 'PO-5480', poAmount: 21300, memo: 'Cold-rolled sheet.', flags: [], lines: [['Cold-rolled sheet, 14 ga', 21300]], status: 'approved', decidedAt: '2026-12-03', decidedBy: 'Priya Raman' },
  { id: 'PAY-2036', vendor: 'Northgate Staffing', invoice: 'INV-771', amount: 7480, due: '2026-12-04', submittedBy: 'Elena Park', submittedAt: '2026-11-30', po: 'PO-5466', poAmount: 7480, memo: 'Temporary labor, week 47.', flags: [], lines: [['Temporary labor, 220 hours', 7480]], status: 'rejected', decidedAt: '2026-12-02', decidedBy: 'Priya Raman', note: 'Hours do not match the signed timesheets.' },
  { id: 'PAY-2035', vendor: 'Pell & Marrow Legal', invoice: 'INV-2025-118', amount: 4150, due: '2026-12-12', submittedBy: 'Jo Lindqvist', submittedAt: '2026-11-29', po: 'PO-5459', poAmount: 4150, memo: 'Contract review.', flags: [], lines: [['Contract review, 10 hours', 4150]], status: 'changes_requested', decidedAt: '2026-12-02', decidedBy: 'Priya Raman', note: 'Please attach the engagement letter.' },
];

const pending = (p) => ({ status: 'pending', ...p });

const LONG_VENDOR = 'Kessler Fastener Supply & Industrial Hardware Distribution Partners of the Upper Midwest, LLC (formerly Kessler-Vandenhoek Holdings)';
const LONG_MEMO = 'Q4 restock of M8 and M10 hardware for line 3, combined with the back-ordered thread locker from the September order that was short-shipped, re-invoiced under a revised number after the vendor’s system migration, and split across two deliveries because the second pallet was held at the cross-dock over the Thanksgiving week. See the attached correspondence for the revised unit pricing agreed on Oct 28.';

/* A small seeded generator, so 'large' is the same 480 rows every time. */
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}
const VENDORS = ['Kessler Fastener Supply', 'Brightline Freight', 'Orrin Machine Works', 'Tamarack Packaging', 'Lumen Office Supply', 'Castell Industrial Gas', 'Fennick Calibration', 'Greywater Utilities', 'Sable Tooling', 'Halvorsen Steel', 'Northgate Staffing', 'Quarry Lane Electric', 'Wexford Lubricants', 'Ironwood Pallet', 'Sutter Safety Supply', 'Bellweather Abrasives'];
const PEOPLE = ['Marcus Bell', 'Elena Park', 'Jo Lindqvist'];

function large() {
  const rnd = seeded(2041);
  const rows = base.map(pending);
  for (let i = 0; i < 471; i++) {
    const amount = Math.round((200 + rnd() * rnd() * 60000) * 100) / 100;
    const day = 9 + Math.floor(rnd() * 20);
    const roll = rnd();
    const flags = roll < 0.06 ? ['duplicate'] : roll < 0.1 ? ['new_vendor'] : amount > 25000 ? ['over_limit'] : [];
    rows.push(pending({
      id: 'PAY-' + (2050 + i), vendor: VENDORS[Math.floor(rnd() * VENDORS.length)], invoice: 'INV-' + (10000 + Math.floor(rnd() * 89999)),
      amount, due: '2026-12-' + String(day).padStart(2, '0'), submittedBy: PEOPLE[Math.floor(rnd() * 3)], submittedAt: '2026-12-0' + (1 + Math.floor(rnd() * 7)),
      po: 'PO-' + (5000 + Math.floor(rnd() * 900)), poAmount: amount, memo: 'Generated for the large dataset scenario.', flags,
      duplicateOf: flags[0] === 'duplicate' ? { id: 'PAY-' + (1500 + i), paidOn: '2026-11-18', invoice: 'on file', amount } : undefined,
      lines: [['Goods and services', amount]],
    }));
  }
  return rows.concat(decided);
}

export function dataset(kind = 'default') {
  const clone = (rows) => JSON.parse(JSON.stringify(rows));
  if (kind === 'empty') return clone(decided);
  if (kind === 'large') return large();
  if (kind === 'long') {
    const rows = clone(base.map(pending));
    Object.assign(rows[0], { vendor: LONG_VENDOR, invoice: 'INV-2026-12-000088213-REV-B-CREDIT-REBILL', memo: LONG_MEMO, submittedBy: 'Marcus Aurelio Bellweather-Santangelo', amount: 1284450912.75, poAmount: 1284450912.75 });
    rows[0].lines = [['M8 hex bolts, zinc plated, class 10.9, DIN 933 full thread, bulk carton of 5,000 with certificate of conformance and lot traceability', 1284450912.75]];
    rows[3].vendor = 'Tamarack Packaging and Corrugated Container Manufacturing Cooperative Association';
    rows[5].memo = LONG_MEMO;
    return rows.concat(clone(decided));
  }
  if (kind === 'returning') {
    const rows = clone(base.map(pending));
    rows.unshift(pending({
      id: 'PAY-2031', vendor: 'Quarry Lane Electric', invoice: 'INV-9017-B', amount: 5320, due: '2026-12-10',
      submittedBy: 'Elena Park', submittedAt: '2026-12-07', po: 'PO-5422', poAmount: 5320,
      memo: 'Panel upgrade, bay 6. Corrected invoice attached.', flags: ['resubmitted'],
      reply: 'Corrected invoice attached. The labor line now matches the signed work order.',
      lines: [['Panel upgrade, materials', 3120], ['Labor, 20 hours', 2200]],
    }));
    return rows.concat(clone(decided));
  }
  return clone(base.map(pending)).concat(clone(decided));
}

export const money = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const day = (iso) => { const [, m, d] = iso.split('-').map(Number); return MONTHS[m - 1] + ' ' + d; };
export function dueIn(iso) {
  const n = Math.round((Date.parse(iso) - Date.parse(TODAY)) / 86400000);
  if (n < 0) return { n, text: Math.abs(n) + (n === -1 ? ' day' : ' days') + ' overdue' };
  if (n === 0) return { n, text: 'Due today' };
  return { n, text: 'Due in ' + n + (n === 1 ? ' day' : ' days') };
}
