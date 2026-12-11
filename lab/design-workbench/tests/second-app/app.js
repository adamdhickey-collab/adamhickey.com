/* A second application, with no code in common with Alder: a lamp with two
   rooms. It exists so the suite can show that the Workbench drives an
   application it has never heard of, and it is the smallest complete
   example of one. README.md, "Registering an application", walks it. */

import { connectWorkbench } from '../../src/client.js';

let config = { alternative: 'button', params: {}, route: '/hall' };
let lit = false;

const wb = connectWorkbench({
  onConfigure(next) { config = { ...config, ...next }; draw(); },
  onNavigate(route) { config.route = route; draw(); },
  onReset() { lit = false; draw(); },
});

function draw() {
  const room = config.route === '/attic' ? 'Attic' : 'Hall';
  const broken = config.params.bulb === 'broken';
  const control = config.alternative === 'switch'
    ? `<button role="switch" aria-checked="${lit}">Lamp</button>`
    : `<button>${lit ? 'Turn off' : 'Turn on'}</button>`;
  document.body.innerHTML = `<main><h1>${room}</h1><p role="status">${broken ? 'The bulb is broken.' : lit ? 'The lamp is on.' : 'The lamp is off.'}</p>${control}</main>`;
  document.querySelector('button').addEventListener('click', () => {
    if (config.params.bulb === 'broken') { wb.event('lamp.failed'); return; }
    lit = !lit; draw(); wb.event(lit ? 'lamp.on' : 'lamp.off');
  });
}

draw();
wb.ready();
