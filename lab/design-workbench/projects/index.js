/* index.js -- the projects the Workbench can open, by name. The first is
   the one a plain address opens; any other is asked for in the address,
   as ?project=larch, or picked in the top bar.

   A project file is data, a few kilobytes of it, so every one is imported
   here and the Workbench has its project the moment it starts. The product
   a project describes is not loaded until that project is the one open.
   To add a project, write its file beside this one and give it a line here
   and a line in the import map in index.html. */

import alder from './alder.js';
import larch from './larch.js';

export const PROJECTS = [alder, larch];
