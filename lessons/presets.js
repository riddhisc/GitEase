// Starting repositories for the Sandbox. Each preset is a short script of commands run on a fresh repo,
// so presets are built by the same engine the learner uses and stay in sync with it.
import {createRepo,teammatePush} from '../engine/git/repo.js';
import {run} from '../engine/git/shell.js';

const BASIC=['git init','echo "hello" > readme.txt','git add .','git commit -m "first commit"','echo "line 2" >> readme.txt','git commit -am "add line 2"'];
const SHOP='https://github.com/you/shop.git';

export const SCRIPTS={
  empty:[],
  basic:BASIC,
  staged:[...BASIC,'echo "my private notes" > notes.txt','git add notes.txt'],
  feature:[...BASIC,'git switch -c feature','echo "login page" > login.txt','git add .','git commit -m "add login page"','echo "login validation" >> login.txt','git commit -am "add login validation"','git switch main','echo "footer" > footer.txt','git add .','git commit -m "add footer"'],
  dirty:[...BASIC,'git switch -c feature','echo "half-finished cart" >> readme.txt'],
  'bad-commit':[...BASIC,'git remote add origin '+SHOP,'git push -u origin main','echo "broken checkout" >> readme.txt','git commit -am "broken checkout"','git push'],
  feature2:[...BASIC,'git switch -c feature','echo "price rounded to 2 decimals" > price-fix.txt','git add .','git commit -m "fix price rounding"','echo "new banner (not ready)" > banner.txt','git add .','git commit -m "wip: new banner"','git switch main'],
  conflict:['git init','echo "title: shop" > app.txt','git add .','git commit -m "add app title"','git switch -c feature','echo "title: shop (feature)" > app.txt','git commit -am "feature title"','git switch main','echo "title: shop (main)" > app.txt','git commit -am "main title"'],
  lost:[...BASIC,'echo "important work" > important.txt','git add .','git commit -m "important work"','git reset --hard HEAD~1'],
  'remote-ahead':[...BASIC,'git remote add origin '+SHOP,'git push -u origin main',r=>teammatePush(r,'origin','main','team.txt','teammate was here','teammate: add team notes'),'echo "my change" >> readme.txt','git commit -am "my local change"'],
};

// Labels for free play (the picker in the Sandbox).
export const PRESET_LABELS={empty:'Empty folder',basic:'Small project (2 commits)',feature:'Two diverging branches',dirty:'Unsaved work on a branch','bad-commit':'A bad commit that is already pushed',feature2:'A bugfix and unfinished work on one branch',conflict:'A merge that will conflict',lost:'A commit lost to a reset','remote-ahead':'You and the remote both have new commits',staged:'A file staged by mistake'};

// Build a fresh repo for a preset id.
export function buildPreset(id){
  const r=createRepo();
  for(const step of SCRIPTS[id]||[])typeof step==='function'?step(r):run(r,step);
  return r;
}
