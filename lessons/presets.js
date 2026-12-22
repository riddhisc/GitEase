// Starting repositories for the Sandbox. Each preset is a short script of commands run on a fresh repo,
// so presets are built by the same engine the learner uses and stay in sync with it.
import {createRepo,teammatePush} from '../engine/git/repo.js';
import {run} from '../engine/git/shell.js';

const BASIC=['git init','echo "hello" > readme.txt','git add .','git commit -m "first commit"','echo "line 2" >> readme.txt','git commit -am "add line 2"'];
const SHOP='https://github.com/you/shop.git';

const CONFLICT=['git init','echo "title: shop" > app.txt','git add .','git commit -m "add app title"','git switch -c feature','echo "title: shop (feature)" > app.txt','git commit -am "feature title"','git switch main','echo "title: shop (main)" > app.txt','git commit -am "main title"'];
// Eight commits; the fifth one breaks price.txt, and nothing says so. Used by the git bisect lesson and challenge.
const BISECT=['git init','echo "price: 10" > price.txt','git add .','git commit -m "add shop prices"',
  'echo "cart" > cart.txt','git add .','git commit -m "add cart page"','echo "header" > header.txt','git add .','git commit -m "style the header"',
  'echo "search" > search.txt','git add .','git commit -m "add search box"','echo "price: NaN" > price.txt','git commit -am "round prices to 2 decimals"',
  'echo "footer" > footer.txt','git add .','git commit -m "add footer"','echo "footer typo fixed" > footer.txt','git commit -am "fix typo in footer"',
  'echo "contact" > contact.txt','git add .','git commit -m "add contact page"'];
// Phase 9 practice repos
const WIP=[...BASIC,'echo \"cart\" > cart.txt','git add .','git commit -m \"wip\"','echo \"cart total\" >> cart.txt','echo \"price list\" > prices.txt','git add .','git commit -m \"wip: totals\"','echo \"cart total: 0\" > cart.txt','git commit -am \"fix typo\"'];
const AHEAD=[...BASIC,'git switch -c feature','echo \"login page\" > login.txt','git add .','git commit -m \"add login page\"','echo \"validate input\" >> login.txt','git commit -am \"add login validation\"','git switch main'];
const MESSY=[...BASIC,'echo \"secrets.env\" > .gitignore','git add .','git commit -m \"ignore secrets\"','echo \"API_KEY=1\" > secrets.env','echo \"debug output\" > debug.tmp','echo \"build log\" > build.log','echo \"work in progress\" >> readme.txt'];
export const SCRIPTS={
  'wip-commits':WIP,'feature-ahead':AHEAD,messy:MESSY,
  'bisect-demo':BISECT,
  bigfile:[...BASIC,'echo "pretend this is 300 MB of image data" > design.psd'],
  empty:[],
  basic:BASIC,
  staged:[...BASIC,'echo "my private notes" > notes.txt','git add notes.txt'],
  feature:[...BASIC,'git switch -c feature','echo "login page" > login.txt','git add .','git commit -m "add login page"','echo "login validation" >> login.txt','git commit -am "add login validation"','git switch main','echo "footer" > footer.txt','git add .','git commit -m "add footer"'],
  dirty:[...BASIC,'git switch -c feature','echo "half-finished cart" >> readme.txt'],
  'bad-commit':[...BASIC,'git remote add origin '+SHOP,'git push -u origin main','echo "broken checkout" >> readme.txt','git commit -am "broken checkout"','git push'],
  feature2:[...BASIC,'git switch -c feature','echo "price rounded to 2 decimals" > price-fix.txt','git add .','git commit -m "fix price rounding"','echo "new banner (not ready)" > banner.txt','git add .','git commit -m "wip: new banner"','git switch main'],
  conflict:CONFLICT,
  lost:[...BASIC,'echo "important work" > important.txt','git add .','git commit -m "important work"','git reset --hard HEAD~1'],
  stashed:[...BASIC,'git switch -c feature','echo "half-finished cart" >> readme.txt','git stash'],
  'deleted-file':[...BASIC,'rm readme.txt'],
  edited:[...BASIC,'echo "oops, a bad edit" >> readme.txt'],
  'wrong-branch':[...BASIC,'echo "new feature" > feature.txt','git add .','git commit -m "add feature (oops, on main)"'],
  'bad-message':[...BASIC,'echo "line 3" >> readme.txt','git commit -am "ad lne 3"'],
  'deleted-branch':[...BASIC,'git switch -c feature','echo "work" > work.txt','git add .','git commit -m "add work"','git switch main','git branch -D feature'],
  detached:[...BASIC,'git checkout HEAD~1','echo "experiment" > exp.txt','git add .','git commit -m "experiment"'],
  'merge-stuck':[...CONFLICT,'git merge feature'],
  'rebase-stuck':[...CONFLICT,'git switch feature','git rebase main'],
  secret:[...BASIC,'echo "API_KEY=abc123" > .env','git add .','git commit -m "add config"'],
  'ignore-demo':[...BASIC,'echo "debug log" > debug.log','echo "SECRET=1" > .env'],
  'no-upstream':[...BASIC,'git remote add origin '+SHOP],
  'remote-ahead':[...BASIC,'git remote add origin '+SHOP,'git push -u origin main',r=>teammatePush(r,'origin','main','team.txt','teammate was here','teammate: add team notes'),'echo "my change" >> readme.txt','git commit -am "my local change"'],
};

// Labels for free play (the picker in the Sandbox).
export const PRESET_LABELS={'wip-commits':'Three noisy wip commits',"feature-ahead":'A feature branch that is ahead of main',messy:'Junk files next to real work',merged:'A merge you regret','bisect-demo':'Eight commits, one of them broke the prices',bigfile:'A big design file to store with LFS',empty:'Empty folder',basic:'Small project (2 commits)',feature:'Two diverging branches',dirty:'Unsaved work on a branch','bad-commit':'A bad commit that is already pushed',feature2:'A bugfix and unfinished work on one branch',conflict:'A merge that will conflict',lost:'A commit lost to a reset','remote-ahead':'You and the remote both have new commits',staged:'A file staged by mistake',edited:'An edit you want to undo',stashed:'Work parked on the stash','deleted-file':'A file deleted by mistake','wrong-branch':'A commit made on the wrong branch','bad-message':'A typo in the last commit message','deleted-branch':'A branch deleted by mistake',detached:'Commits made on a detached HEAD','rebase-stuck':'A rebase stopped by a conflict','merge-stuck':'A merge stopped by a conflict',secret:'A secret committed by mistake','ignore-demo':'Log and secret files Git should ignore','no-upstream':'A repo with a remote but nothing pushed yet'};

// Build a fresh repo for a preset id.
export function buildPreset(id){
  const r=createRepo();
  for(const step of SCRIPTS[id]||[])typeof step==='function'?step(r):run(r,step);
  return r;
}
SCRIPTS.merged=[...SCRIPTS.feature,'git merge feature'];   // feature and main had diverged, so this is a real merge commit
