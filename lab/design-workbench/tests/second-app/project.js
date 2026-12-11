/* The smallest project file that uses every required part. */
export default {
  id: 'lamp',
  name: 'Lamp',
  kind: 'Test project',
  summary: 'A lamp in two rooms.',
  app: { url: 'tests/second-app/app.html' },
  home: '/hall',
  screens: [
    { id: 'hall', name: 'Hall', route: '/hall', about: 'The first room.', source: 'app.js' },
    { id: 'attic', name: 'Attic', route: '/attic', about: 'The second room.', source: 'app.js' },
  ],
  alternatives: [
    { id: 'button', letter: 'A', name: 'Button', hypothesis: 'A button that says what it will do.', watch: 'Whether the state is clear.', source: 'app.js' },
    { id: 'switch', letter: 'B', name: 'Switch', hypothesis: 'A switch that says what is true.', watch: 'Whether the action is clear.', source: 'app.js' },
  ],
  scenarios: {
    dimensions: { bulb: { label: 'Bulb', options: { ok: 'Working', broken: 'Broken' } } },
    presets: [
      { id: 'default', name: 'Default', about: 'A working bulb.' },
      { id: 'broken', name: 'Broken bulb', about: 'The lamp cannot turn on.', params: { bulb: 'broken' } },
    ],
  },
  journeys: [
    { id: 'light', name: 'Light the hall', about: 'From dark to lit.', steps: [
      { id: 'arrive', name: 'Arrive', route: '/hall', about: 'Is it dark?' },
      { id: 'lit', name: 'Lit', after: 'event', done: 'lamp.on', about: 'Does it say so?' },
    ] },
  ],
  criteria: [{ id: 'clarity', name: 'Clarity', ask: 'Is the state clear?' }],
  guidelines: { designSystem: ['Use a native button.'], accessibility: ['The state is announced.'], unchanged: ['The room addresses.'] },
};
