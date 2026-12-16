/* index.js -- the projects the Workbench can open. The first is the one a
   plain address opens. Any other is opened by name, in the address:
   ?project=alder.

   Passdown, the shift handover, is the sample the Workbench shows. Alder, the
   payment approvals product, was the first sample and is kept by name: the
   suite drives the Workbench through it, and pages written about it open it.

   A project file is data, a few kilobytes of it, so every one is imported
   here and the Workbench has its project the moment it starts. The product
   a project describes is not loaded until that project is the one open.
   To add a project, write its file beside this one and give it a line here
   and a line in the import map in index.html. */

import passdown from './passdown.js';
import alder from './alder.js';

export const PROJECTS = [passdown, alder];
