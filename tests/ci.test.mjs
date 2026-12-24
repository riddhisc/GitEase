// The workflow: pull-request tests must not share a queue with deploys.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const yml=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8').replace(/\r/g,'');
const [top,jobs]=yml.split('\njobs:\n'),testJob=jobs.split('\n  deploy:\n')[0],deploy=jobs.split('\n  deploy:\n')[1];

test('no workflow-wide concurrency group',()=>assert.doesNotMatch(top,/^concurrency:/m));
test('tests and deploy queue separately; a deploy is never cancelled',()=>{
  assert.match(testJob,/concurrency:\n\s+group: test-\$\{\{ github\.event_name \}\}-\$\{\{ github\.ref \}\}/);
  assert.match(deploy,/concurrency:\n\s+group: pages\n\s+cancel-in-progress: false/);
});

test('the browser job installs a pinned Playwright, runs the smoke test, and e2e/ is not published',()=>{
  const browser=jobs.split('\n  browser:\n')[1].split('\n  deploy:\n')[0];
  assert.match(browser,/playwright==\d+\.\d+\.\d+/);assert.match(browser,/python e2e\/smoke\.py/);
  assert.match(browser,/concurrency:\n\s+group: browser-/);
  assert.match(deploy,/--exclude='e2e'/);
});
