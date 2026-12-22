// All lessons in order, grouped for the sidebar, numbered automatically, with their one-line subtitle and quick-check questions.
import {level0} from './level0.js';
import {basics} from './basics.js';
import {everyday} from './everyday.js';
import {github} from './github.js';
import {tools} from './tools.js';
import {collab} from './collab.js';
import {further} from './further.js';
import {EXTRA} from './quizzes.js';

const SUBS={'first-repo':'init, add and commit, step by step',branching:'Work safely, away from main','merge-vs-rebase':'Two ways to combine work',stash:'Park unsaved changes','reset-vs-revert':'Two safe ways to undo','cherry-pick':'Copy a single commit',
  'merge-conflicts':'When Git cannot choose for you',gitignore:'Keep logs and secrets out','reflog-recovery':'Get \u201clost\u201d commits back','tags-releases':'Name a version and ship it',
  'push-and-pr':'Share work and get it reviewed','ci-checks':'Automatic checks on every push','workflow-file':'How a workflow is written','pages-deploy':'Publish your site automatically','fix-failed-build':'Read errors and fix them',
  patches:'Share a change as a file','forks-vs-branches':'Contribute to someone else\u2019s repo','branch-protection':'Make main hard to break','secrets-in-workflows':'Keep keys out of code',
  bisect:'Binary-search your history for a bug','signing-commits':'Prove a commit is really yours','git-lfs':'Keep huge files out of your history',
  'squash-commits':'Fold noisy commits into one','fast-forward-merge':'Why a merge sometimes makes no commit','git-clean':'Delete untracked junk safely','undo-merge':'Take a regretted merge back'};
const LAYOUT=[['Level 0: start here',level0],['Git basics',[...basics,...everyday]],['GitHub & deployment',github],['Workflow tools',tools],['Safety & collaboration',collab],['Going further',further]];

export const LESSONS=LAYOUT.flatMap(([group,list])=>list.map(l=>(l.group=group,l)));
LESSONS.forEach((l,i)=>{l.n=i+1;l.sub=SUBS[l.id]});

// Lessons that offer a "Try this in the Sandbox" button: a starting repo, or "ch:<id>" to open a challenge.
const TRY={'first-repo':'ch:first-commit',branching:'basic','merge-vs-rebase':'feature',stash:'dirty','reset-vs-revert':'bad-commit','cherry-pick':'feature2','merge-conflicts':'ch:resolve-conflict',gitignore:'ch:ignore-files','reflog-recovery':'ch:rescue-lost','tags-releases':'ch:tag-release','push-and-pr':'remote-ahead'};
TRY.bisect='ch:find-bad-commit';TRY['signing-commits']='ch:sign-commits';TRY['git-lfs']='ch:track-big-files';TRY['squash-commits']='ch:squash-wip';TRY['fast-forward-merge']='ch:fast-forward';TRY['git-clean']='ch:clean-junk';TRY['undo-merge']='ch:undo-merge';
LESSONS.forEach(l=>{if(TRY[l.id])l.sandbox=TRY[l.id]});

// Every lesson's quick check: its own multiple-choice question first, then any extra questions.
LESSONS.forEach(l=>{l.quiz=[{type:'choice',q:l.q[0],opts:l.q[1],ok:l.q[2],why:l.q[3]},...(EXTRA[l.id]||[])]});
