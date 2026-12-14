// Safety & collaboration: forks, branch protection, and keeping secrets out of code.
const J=(n,s,t)=>[n,s,t],HF=['your fork (origin)','your computer'];

export const collab=[
{id:'forks-vs-branches',file:'fork_workflow.sh',cmd:'fork / clone / upstream',title:'Forks vs Branches',
 lines:['# GitHub: click Fork','git clone <your-fork-url>','git remote add upstream <original-url>','git switch -c fix-typo','git push -u origin fix-typo','# GitHub: open a Pull Request to the original'],
 steps:[
 {l:-1,c:'you can read someone else\u2019s repo, but you cannot push to it',h:['original (upstream)','your computer'],e:['','empty'],m:'\u25cf',b:[['main'],[]]},
 {l:0,c:'Fork makes your own copy of the whole repository on GitHub',h:['original (upstream)','your fork'],m:'\u25cf',b:[['main'],['main (your copy)']]},
 {l:1,c:'clone downloads your fork to your computer',h:HF,m:'\u25cf',b:[['main'],['main']]},
 {l:2,c:'upstream is a second remote: the original, so you can pull its updates',h:['remote name','points at'],m:'\u25cf',b:[['origin','upstream'],['your fork','the original repo']]},
 {l:3,c:'a branch keeps your fix separate from main',h:HF,m:'\u25cf',b:[['main'],['main','fix-typo']]},
 {l:4,c:'push sends the branch to YOUR fork, not to the original',h:HF,m:'\u25cf',b:[['main','fix-typo'],['main','fix-typo']]},
 {l:5,c:'a Pull Request asks the original project to take your change',t:'your fork/fix-typo \u2192 original/main',p:[J('Pull Request','run','waiting for the maintainers')]}],
 when:'When you want to change a project you do not have write access to. In your own project you only need branches.',mist:'Trying to push to upstream. You can only push to your own fork (origin) and then open a pull request.',
 q:['What is the difference between a fork and a branch?',['They are the same thing','A fork is a separate copy of the whole repository; a branch is a line of work inside one repository','A branch is a copy kept on GitHub'],1,'A fork is your own copy of someone else\u2019s repo, on your GitHub account. A branch lives inside one repository.']},
{id:'branch-protection',file:'branch_protection.sh',cmd:'branch protection rules',title:'Branch Protection',
 lines:['# Settings \u2192 Branches \u2192 Add rule for main','# \u2713 Require a pull request before merging','# \u2713 Require status checks to pass','git push origin main   # now blocked','# open a PR, wait for green checks, get approval, merge'],
 steps:[
 {l:-1,c:'by default anyone with write access can push straight to main',t:'branch rules on main',p:[J('push to main','ok','allowed for everyone'),J('review','wait','not required')]},
 {l:0,c:'you add a rule for main: it becomes a protected branch',t:'branch rules on main',p:[J('rule: main','run','protected branch')]},
 {l:1,c:'rule one: changes must arrive through a pull request',t:'branch rules on main',p:[J('rule: main','ok','pull request required'),J('review','run','1 approval needed')]},
 {l:2,c:'rule two: CI checks must pass before merging',t:'branch rules on main',p:[J('require pull request','ok','on'),J('require status checks','ok','CI must be green')]},
 {l:3,c:'a direct push is now rejected. That is the rule working',t:'git push origin main',p:[J('push to main','bad','rejected: protected branch'),J('why','wait','changes must come through a pull request')]},
 {l:4,c:'the safe path: a PR with green checks and an approval can be merged',t:'Pull Request #7',p:[J('CI checks','ok','all passed'),J('review','ok','approved'),J('merge','ok','allowed')]}],
 when:'On any repository where main must always work: teams, projects with users, anything you deploy.',mist:'Asking an admin to bypass the rule \u201cjust this once\u201d. The rule exists for exactly the rushed moments.',
 q:['A teammate runs git push origin main on a protected branch. What happens?',['It works if the tests pass on their computer','It is rejected: changes must come through a pull request','It is queued for review'],1,'A protected branch refuses direct pushes. The change has to go through a pull request that meets the rules.']},
{id:'secrets-in-workflows',file:'secrets_workflow.yml',cmd:'secrets in GitHub Actions',title:'Secrets in Workflows',
 lines:['# Settings \u2192 Secrets and variables \u2192 Actions \u2192 New secret: API_KEY','name: Deploy','env:','  API_KEY: ${{ secrets.API_KEY }}','# never type the real key in the YAML or in the code'],
 steps:[
 {l:-1,c:'a workflow needs an API key. Where should it live?',t:'where a secret should live',p:[J('your code','bad','a key typed here is public history'),J('GitHub secret','wait','encrypted and hidden')]},
 {l:0,c:'you store the key as a secret in the repository settings',t:'where a secret should live',p:[J('secret API_KEY','ok','stored encrypted by GitHub'),J('your code','ok','contains no key')]},
 {l:1,c:'the workflow file is normal code: anyone who can see the repo can read it',t:'workflow file',p:[J('name: Deploy','ok','the workflow')]},
 {l:2,c:'env: starts a list of settings the job can use',t:'workflow file',p:[J('name: Deploy','ok','the workflow'),J('env:','run','settings for the job')]},
 {l:3,c:'${{ secrets.API_KEY }} is only a placeholder. GitHub fills in the real value while the job runs',t:'when the job runs',p:[J('workflow file','ok','only the placeholder'),J('running job','run','receives the real key'),J('log','ok','shows *** instead of the key')]},
 {l:4,c:'a key in code is public history. If one leaks: revoke it first, then store the new one as a secret',t:'if a key leaks',p:[J('key in the code','bad','anyone who can see the repo has it'),J('fix','run','revoke the old key, then add a new secret')]}],
 when:'Any time a workflow, or your code, needs a password, token or API key.',mist:'Deleting the commit that contains a key. It has already been seen: revoke the key, because deleting does not un-leak it.',
 q:['You accidentally pushed an API key. What is the FIRST thing to do?',['Delete the commit','Revoke the key and create a new one','Make the repository private'],1,'Deleting the commit or hiding the repo does not un-leak a key. Revoking it is what actually protects you.']},
];
