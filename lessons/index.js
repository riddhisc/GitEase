// All lessons in order, tagged with their sidebar group and one-line subtitle.
import {basics} from './basics.js';
import {github} from './github.js';
import {tools} from './tools.js';

const SUBTITLES=['Work safely, away from main','Two ways to combine work','Park unsaved changes','Two safe ways to undo','Copy a single commit','Share work and get it reviewed','Automatic checks on every push','How a workflow is written','Publish your site automatically','Read errors and fix them','Share a change as a file'];
const tag=(list,group)=>list.map(l=>(l.group=group,l));

export const LESSONS=[...tag(basics,'Git basics'),...tag(github,'GitHub & deployment'),...tag(tools,'Workflow tools')];
LESSONS.forEach((l,i)=>{l.sub=SUBTITLES[i]});
