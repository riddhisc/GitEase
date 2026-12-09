// Entry point: renders every section from the data files, wires the controls, then opens the lesson in the URL hash.
import {renderReference} from './reference.js';
import {renderTabs,bindTabs} from './tabs.js';
import {bindPlayerControls,load} from './player.js';
import {initFinder} from './finder-ui.js';
import {renderNav,view} from './nav.js';
import {initKeys} from './keys.js';
import {initTheme} from './theme.js';
import {initWatch} from './watch.js';

renderReference();
renderTabs();bindTabs();
bindPlayerControls();
initFinder();
renderNav();
initKeys();
view('learn');
initTheme();
initWatch();
load(location.hash.slice(1));
