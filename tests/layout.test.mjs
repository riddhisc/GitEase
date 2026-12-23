// The top bar must keep all six tabs reachable at laptop widths. (Measured in a real browser: before these rules the
// tabs sat behind a scrollbar from 861 to about 1440 pixels wide.) These checks keep the rules from being removed.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
test('below 1480px the tagline is hidden',()=>assert.match(css,/@media \(min-width:861px\) and \(max-width:1479px\)\{\.brand small\{display:none\}\}/));
test('between 861 and 1339px the tabs get their own row under the header',()=>
  assert.match(css,/@media \(min-width:861px\) and \(max-width:1339px\)\{\.top\{flex-wrap:wrap;row-gap:6px\}\.nav\{flex-basis:100%;order:3;min-width:0\}\}/));
test('phones keep the fixed bottom bar (860px and below)',()=>assert.match(css,/@media \(max-width:860px\)\{\.nav\{flex-basis:100%;order:3;min-width:0\}/));

test('print: chrome is hidden, black on white, and a lesson prints its steps as a list',()=>{
  const print=css.slice(css.indexOf('@media print{'));
  for(const sel of ['.top','.nav','.ctl','aside','dialog','#onboard','.updatebar'])assert.ok(print.includes(sel),`print hides ${sel}`);
  assert.match(print,/background:#fff!important/);assert.match(print,/\.printonly\{display:block!important/);
  assert.match(css,/\.printonly\{display:none\}/);   // on screen the step list stays hidden
  const js=readFileSync(new URL('../ui/print.js',import.meta.url),'utf8');
  assert.match(js,/beforeprint/);assert.match(js,/afterprint/);assert.match(js,/details:not\(\[open\]\)/);
  assert.match(readFileSync(new URL('../index.html',import.meta.url),'utf8'),/id="printsteps"/);
});
