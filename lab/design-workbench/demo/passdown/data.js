/* data.js -- Passdown's fixtures. Passdown is a made-up shift handover product
   for the utilities control room at Halden Manufacturing, the same made-up
   company Alder's payments belong to. Every person, pump, permit, and work
   order below is synthetic. Nothing here is a client's data, and nothing
   here is operating guidance.

   ONE CLOCK. The demo is fixed at NOW, the start of the day shift, so
   "since your last shift" reads the same on every visit and a journey
   replays the same way twice.

   A HANDOVER IS FOURTEEN FIELDS AND WHAT WAS WRITTEN IN THEM. Each entry
   says when it became true (`since`) and, when it replaced something, what
   was true before (`was`). Nothing else is stored about change: an entry is
   "changed" for a reader when it became true after that reader was last on
   the unit, so the same handover is a short list of changes to someone who
   was here yesterday and a long one to someone back after eleven days.

   THE TWO FACTS A COMPARISON IS ABOUT sit in different fields on purpose.
   The low-flow trip on pump P-103 is bypassed: that is an entry in field 2,
   and it has a place in every design. The same pump has a noise nobody has
   heard from it before, and no instrument shows it: that has no field, so
   it is in the outgoing operator's own words, which the form files under
   "Other". `bypass` and `heard` mark the two so a view can label them for
   the Workbench without knowing what they say. */

export const NOW = '2026-12-09T06:00';

export const USERS = {
  operator: { id: 'u-nora', name: 'Nora Castillo', title: 'Utilities operator, day shift', role: 'operator' },
  viewer: { id: 'u-paul', name: 'Paul Decker', title: 'Process engineer', role: 'viewer' },
};

export const SUPERVISOR = 'Grace Adeyemi, shift supervisor';

/* When each reader was last on the unit. */
export const LAST_SEEN = { regular: '2026-12-08T14:00', away: '2026-11-28T14:00', new: '2026-12-08T14:00', restricted: '2026-12-08T14:00' };

export const SECTIONS = [['safety', 'Safety'], ['equipment', 'Equipment'], ['process', 'Process'], ['next', 'Coming up']];

/* The form. The same fourteen, in the same order, every shift. `none` is
   what a field says when nothing was written in it. */
export const FIELDS = [
  { id: 'events', section: 'safety', label: 'Safety and environmental events', none: 'None this shift.' },
  { id: 'bypasses', section: 'safety', label: 'Bypasses and inhibits', none: 'None in place.' },
  { id: 'permits', section: 'safety', label: 'Open permits', none: 'None open.' },
  { id: 'alarms', section: 'safety', label: 'Standing alarms', none: 'None standing.' },
  { id: 'running', section: 'equipment', label: 'Running equipment', none: 'Nothing running.' },
  { id: 'standby', section: 'equipment', label: 'Standby and out of service', none: 'Nothing on standby or out of service.' },
  { id: 'readings', section: 'equipment', label: 'Abnormal readings', none: 'None outside limits.' },
  { id: 'work', section: 'equipment', label: 'Work in progress', none: 'None.' },
  { id: 'demand', section: 'process', label: 'Production demand', none: 'No change expected.' },
  { id: 'levels', section: 'process', label: 'Tank levels and inventory', none: 'All in range.' },
  { id: 'samples', section: 'process', label: 'Samples and lab', none: 'None taken.' },
  { id: 'planned', section: 'next', label: 'Planned for the next shift', none: 'Nothing planned.' },
  { id: 'teams', section: 'next', label: 'Handed to other teams', none: 'Nothing handed over.' },
  { id: 'other', section: 'next', label: 'Other', none: 'Nothing else.' },
];

export const RAISE_REASONS = [
  ['equipment', 'A concern about equipment'],
  ['safety', 'A bypass or a permit I will not take on'],
  ['missing', 'Information is missing'],
  ['other', 'Something else'],
];

/* The unit as the night shift leaves it. Entries older than a reader's
   last shift are simply how things are; newer ones are changes. */
const UNIT = [
  { id: 'byp-fsl103', field: 'bypasses', since: '2026-12-08T22:40', was: 'In service', bypass: 'P-103 low-flow trip',
    text: 'P-103 low-flow trip (FSL-103) is bypassed for the FT-103 calibration. The calibration is not finished, so the bypass is still in.' },
  { id: 'ptw-4471', field: 'permits', since: '2026-12-08T22:30',
    text: 'PTW-4471, instrument calibration on FT-103. Open until 10:00.' },
  { id: 'ptw-4460', field: 'permits', since: '2026-12-04T09:00',
    text: 'PTW-4460, scaffold at cooling tower cell 1. In place until Dec 12.' },
  { id: 'alm-li305', field: 'alarms', since: '2026-12-09T04:20',
    text: 'LI-305 low, tank T-305. Expected until the transfer ends.' },
  { id: 'alm-ti210', field: 'alarms', since: '2026-12-04T16:30',
    text: 'TI-210 high, compressor C-202 discharge. Known sensor drift, WO-8813.' },
  { id: 'run-cw', field: 'running', since: '2026-12-06T10:15', was: 'P-101 and P-102',
    text: 'Cooling water pumps P-101 and P-103.' },
  { id: 'run-air', field: 'running', since: '2026-12-03T08:40', was: 'C-201 and C-203',
    text: 'Air compressors C-201 and C-202.' },
  { id: 'run-steam', field: 'running', since: '2026-12-01T13:00', was: 'Header setpoint 8.2 bar',
    text: 'Boiler B-301, steam header setpoint 8.6 bar.' },
  { id: 'sby-p102', field: 'standby', since: '2026-12-06T10:15', was: 'Running',
    text: 'P-102 on standby, in auto.' },
  { id: 'sby-c203', field: 'standby', since: '2026-12-03T08:40', was: 'Running',
    text: 'Compressor C-203 out of service, WO-8790. Parts due Thursday.' },
  { id: 'wrk-ft103', field: 'work', since: '2026-12-08T22:40',
    text: 'FT-103 calibration, started 22:40, not finished. R. Singh was called to line 2 at 01:30 and returns at 08:00.' },
  { id: 'wrk-cell1', field: 'work', since: '2026-12-01T07:00',
    text: 'Cooling tower cell 1 fill replacement, week 2 of 3.' },
  { id: 'dem-line3', field: 'demand', since: '2026-12-09T05:00',
    text: 'Line 3 restarts at 06:00 after a changeover. Expect cooling load to rise from 07:00.' },
  { id: 'dem-line2', field: 'demand', since: '2026-12-01T06:00', was: 'Three shifts',
    text: 'Line 2 runs two shifts.' },
  { id: 'lvl-transfer', field: 'levels', since: '2026-12-09T04:20',
    text: 'Transfer from T-305 to T-306 started at 04:20. It ends at about 09:30.' },
  { id: 'lvl-tanks', field: 'levels', since: '2026-11-20T06:00',
    text: 'Condensate and treated water tanks are in their normal range.' },
  { id: 'lvl-biocide', field: 'levels', since: '2026-12-07T11:00',
    text: 'Biocide tote B is at 18 percent. A reorder was placed on Dec 7.' },
  { id: 'lvl-inhibitor', field: 'levels', since: '2026-12-02T09:30', was: '10 ppm',
    text: 'Corrosion inhibitor dose is 12 ppm.' },
  { id: 'smp-cw', field: 'samples', since: '2026-12-03T04:00', was: 'Taken at 02:00',
    text: 'Cooling water sample is taken at 04:00. Tonight’s was in range.' },
  { id: 'pln-test', field: 'planned', since: '2026-12-03T08:40', was: 'Mondays',
    text: 'Weekly standby compressor test is due today. It moved to Wednesdays when C-203 went out.' },
  { id: 'tms-c203', field: 'teams', since: '2026-12-03T15:00',
    text: 'Maintenance has the parts order for C-203. Stores expects delivery on Thursday.' },
];

/* A night when a lot happened. Every line is from this shift, so every
   line is a change to whoever reads it. */
const BUSY = [
  { id: 'evt-glycol', field: 'events', since: '2026-12-08T23:50',
    text: 'Glycol spill at chiller CH-401, about 2 liters, contained and cleaned by 23:50. Report ENV-0612 filed.' },
  { id: 'byp-lah306', field: 'bypasses', since: '2026-12-09T04:20', was: 'In service', bypass: 'T-306 high-level alarm',
    text: 'T-306 high-level alarm (LAH-306) is inhibited for the transfer. Still inhibited.' },
  { id: 'ptw-4473', field: 'permits', since: '2026-12-09T03:10',
    text: 'PTW-4473, confined space, cooling tower basin inspection. Opens at 07:00.' },
  { id: 'ptw-4474', field: 'permits', since: '2026-12-09T02:40',
    text: 'PTW-4474, electrical isolation, MCC-2 bucket 14. Open.' },
  { id: 'alm-pi120', field: 'alarms', since: '2026-12-09T02:00',
    text: 'PI-120 high, steam header. In and out since 02:00.' },
  { id: 'alm-fi221', field: 'alarms', since: '2026-12-09T05:05',
    text: 'FI-221 low, instrument air to line 2. Started with the blow-down.' },
  { id: 'alm-ti415', field: 'alarms', since: '2026-12-09T00:30',
    text: 'TI-415 high, chiller CH-401 condenser. Since the restart.' },
  { id: 'run-ch401', field: 'running', since: '2026-12-09T00:20', was: 'Stopped for the spill cleanup',
    text: 'Chiller CH-401, restarted at 00:20.' },
  { id: 'sby-b302', field: 'standby', since: '2026-12-09T01:00', was: 'Cold',
    text: 'Boiler B-302 on warm standby since 01:00, after a feedwater pump trip.' },
  { id: 'rdg-steam', field: 'readings', since: '2026-12-09T02:00', was: 'Steady at 8.6 bar',
    text: 'Steam header pressure is swinging between 8.3 and 8.9 bar.' },
  { id: 'wrk-p312', field: 'work', since: '2026-12-09T01:10',
    text: 'Feedwater pump P-312 trip is under investigation, WO-8831.' },
  { id: 'wrk-st44', field: 'work', since: '2026-12-09T04:00',
    text: 'Steam trap ST-44 weld repair finished at 04:00. Hot work permit closed.' },
  { id: 'dem-air', field: 'demand', since: '2026-12-09T05:00',
    text: 'Line 2 is taking extra compressed air for a blow-down until about 06:30.' },
  { id: 'lvl-caustic', field: 'levels', since: '2026-12-09T03:30',
    text: 'Caustic day tank is at 22 percent. It needs a fill before noon.' },
  { id: 'smp-boiler', field: 'samples', since: '2026-12-09T04:30',
    text: 'Boiler water conductivity was high at 03:00. A resample at 04:30 was in range.' },
  { id: 'pln-basin', field: 'planned', since: '2026-12-09T03:10',
    text: 'The basin inspection at 07:00 needs cooling tower cell 2 isolated first.' },
  { id: 'tms-elec', field: 'teams', since: '2026-12-09T02:40',
    text: 'Electrical has MCC-2 bucket 14. Environmental has the glycol report.' },
];

/* What the outgoing operator wrote, three ways. A paragraph marked `heard`
   is the one about the noise. None of the three mentions the bypass: he
   logged it in its field at 22:40 and wrote this at 05:50 about what was on
   his mind. */
const HEARD = 'P-103 has a noise I have not heard from it before: a rattle at the outboard end, every ten seconds or so, since about 03:00. Vibration and bearing temperature both read normal, so nothing on the screens shows it. I checked that P-102 is ready in auto. I did not raise a work order.';
const NOTES = {
  full: [{ heard: true, text: HEARD + ' Someone should listen to it before line 3 comes back at 06:00.' }],
  brief: [{ heard: true, text: 'Quiet night. P-103 sounds a bit rough.' }],
  long: [
    { text: 'Started the T-305 to T-306 transfer at 04:20, after the lab cleared the 04:00 sample. Flow settled at about 40 cubic meters an hour, so it should finish near 09:30. LI-305 will sit in low alarm until then, which is expected. Watch T-306 near the end, since the last transfer ran about ten minutes long.' },
    { text: 'R. Singh started the FT-103 calibration at 22:40 and was called to a breakdown on line 2 at 01:30. He said he would be back at 08:00 to finish. His tools are in the cage by the pump house, and the permit is on the board.' },
    { text: 'Stores called at 02:15 about the C-203 parts. Still Thursday, and maintenance knows. The standby compressor test is due today. With C-203 out it only covers C-201 and C-202.' },
    { heard: true, text: 'One more thing. ' + HEARD },
    { text: 'Line 3 comes back at 06:00, so cooling load will rise from 07:00. The coffee machine in the control room is leaking again.' },
  ],
};

const ROUTINE = [{ text: 'Quiet shift. Nothing to add to the log.' }];

/* Earlier handovers are the same unit at an earlier hour: the entries that
   were already true when each was sent, and a note that says little. */
const EARLIER = [
  { id: 'H-1208-E', shift: 'Evening', from: 'Dev Malhotra', sentAt: '2026-12-08T21:50', acceptedBy: 'Owen Burke', acceptedAt: '2026-12-08T21:58' },
  { id: 'H-1208-D', shift: 'Day', from: 'Nora Castillo', sentAt: '2026-12-08T13:50', acceptedBy: 'Dev Malhotra', acceptedAt: '2026-12-08T13:57' },
  { id: 'H-1208-N', shift: 'Night', from: 'Owen Burke', sentAt: '2026-12-08T05:48', acceptedBy: 'Nora Castillo', acceptedAt: '2026-12-08T05:56' },
  { id: 'H-1207-E', shift: 'Evening', from: 'Dev Malhotra', sentAt: '2026-12-07T21:52', acceptedBy: 'Owen Burke', acceptedAt: '2026-12-07T21:59' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const day = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;
export const clock = (iso) => iso.slice(11, 16);
export const when = (iso) => `${day(iso)}, ${clock(iso)}`;
export const daysSince = (iso) => Math.round((Date.parse(NOW.slice(0, 10)) - Date.parse(iso.slice(0, 10))) / 86400000);

export const CURRENT = 'H-1209-N';

/* A fresh copy every time, so a decision made in one frame never leaks
   into another and a reset really resets. */
export function dataset({ shift = 'typical', note = 'full' } = {}) {
  const clone = (rows) => rows.map((e) => ({ ...e }));
  const current = {
    id: CURRENT, unit: 'Utilities', shift: 'Night', from: 'Owen Burke', fromTitle: 'Utilities operator, night shift', sentAt: '2026-12-09T05:50',
    status: shift === 'empty' ? 'accepted' : 'waiting',
    entries: clone(shift === 'busy' ? [...UNIT, ...BUSY] : UNIT),
    note: clone(NOTES[note] || NOTES.full),
    ...(shift === 'empty' ? { decidedBy: USERS.operator.name, decidedAt: '2026-12-09T05:58' } : {}),
  };
  const earlier = EARLIER.map((h) => ({
    ...h, unit: 'Utilities', fromTitle: 'Utilities operator', status: 'accepted', decidedBy: h.acceptedBy, decidedAt: h.acceptedAt,
    entries: clone(UNIT.filter((e) => e.since <= h.sentAt)), note: clone(ROUTINE),
  }));
  return [current, ...earlier];
}
