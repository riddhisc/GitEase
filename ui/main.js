// Entry point: renders every section from the data files, wires the controls, then opens the lesson in the URL hash.
import {renderReference} from './reference.js';
import {renderTabs,bindTabs} from './tabs.js';
import {bindPlayerControls,load,current} from './player.js';
import {initFinder} from './finder-ui.js';
import {renderNav,view} from './nav.js';
import {initKeys} from './keys.js';
import {initTheme} from './theme.js';
import {initWatch} from './watch.js';
import {initSandbox,openSandbox} from './sandbox.js';
import {$} from './dom.js';
import {initRescue} from './rescue.js';
import {initReview} from './quiz.js';

renderReference();
renderTabs();bindTabs();
bindPlayerControls();
initFinder();
renderNav();
initKeys();
view('learn');
initTheme();
initWatch();
initSandbox();
initRescue();
initReview();
$('try-sb').onclick=()=>{const c=current();if(c&&c.sandbox)openSandbox(c.sandbox)};
load(location.hash.slice(1));
