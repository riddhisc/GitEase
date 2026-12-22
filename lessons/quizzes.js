// Extra quick-check questions beyond each lesson's first multiple-choice question (which lives with the lesson).
//   order:   put the steps in the right order            {type,q,steps,why}
//   spot:    click the line that contains the mistake    {type,q,lines,bad,why}
//   predict: pick the commit graph the command produces  {type,q,preset,setup,ask,decoys,why}  (graphs come from the engine)
export const EXTRA={
  bisect:[{type:'order',q:'Put the steps of a bisect hunt in the right order.',steps:['git bisect start','git bisect bad','git bisect good HEAD~7','# test, then: git bisect good or git bisect bad','git bisect reset'],
    why:'Start the hunt, name a bad and a good commit, answer good or bad for each commit Git shows you, and reset when it names the culprit.'}],
  branching:[{type:'order',q:'Put these in the right order to start a feature safely.',steps:['git switch -c feature','git add .','git commit -m "add login"','git push -u origin feature'],
    why:'Make the branch first so the commit lands on it, then stage, commit, and finally publish the branch.'}],
  'merge-vs-rebase':[{type:'predict',q:'You are on feature. What does the history look like after this command?',preset:'feature',setup:['git switch feature'],ask:'git rebase main',decoys:['git merge main','git reset --hard main'],
    why:'Rebase copies your commits on top of main, giving one straight line. Merge would add a merge commit, and reset --hard would throw your commits away.'}],
  stash:[{type:'order',q:'You are mid-edit and need to fix something on main. What is the order?',steps:['git stash','git switch main','# fix the bug and commit','git switch feature','git stash pop'],
    why:'Park the edits first so the folder is clean, do the urgent work, come back, then bring your edits back.'}],
  'reset-vs-revert':[{type:'spot',q:'The bad commit is already pushed and teammates have it. Which line is the mistake?',lines:['git log --oneline','4f2a9c1 broken checkout (pushed, teammates pulled)','git reset --hard HEAD~1','git push --force'],bad:2,
    why:'reset rewrites history that other people already have, and the force-push then overwrites their work. git revert adds a new commit instead and is safe on shared branches.'}],
  'cherry-pick':[{type:'predict',q:'You are on main. What does this command do?',preset:'feature',ask:'git cherry-pick feature~1',decoys:['git merge feature','git rebase feature'],
    why:'Cherry-pick copies just that one commit onto main as a new commit, and feature stays where it is. Merge would join both branches with a merge commit, and rebase would move main on top of feature.'}],
  'push-and-pr':[{type:'order',q:'Put the pull request flow in order.',steps:['git switch -c feature','git push -u origin feature','# open a Pull Request on GitHub','# get it reviewed and merged','git switch main','git pull'],
    why:'Work on a branch, publish it, get it reviewed and merged on GitHub, then update your own main.'}],
  'ci-checks':[{type:'spot',q:'This workflow fails because the tests cannot find the code. Which line is missing something?',lines:['on: push','jobs:','  test:','    runs-on: ubuntu-latest','    steps:','      - run: npm test'],bad:5,
    why:'A fresh runner starts empty. Without an actions/checkout step first, there is no code to test.'}],
  'workflow-file':[{type:'spot',q:'GitHub rejects this workflow file. Which line has the mistake?',lines:['name: CI','on: push','jobs:','test:','  runs-on: ubuntu-latest','  steps:','    - run: npm test'],bad:3,
    why:'test: must be indented under jobs:. In YAML the spaces show what belongs to what.'}],
  'fix-failed-build':[{type:'order',q:'Put the steps for reading a failed build in order.',steps:['Open the Actions tab','Open the failed run','Find the first red step','Read its error message','Fix it and push again'],
    why:'Go from the list of runs to the failed one, then find the FIRST red step: later steps are just fallout.'}],
  patches:[{type:'order',q:'Apply a patch and publish it. What is the order?',steps:['git apply --check fix.patch','git apply --cached fix.patch','git commit -m "Apply fix"','git checkout -- index.html','git push'],
    why:'Test it first, apply it, save it, refresh your working file from the commit, and push.'}],
};
