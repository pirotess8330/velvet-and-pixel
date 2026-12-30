import assert from 'node:assert/strict';
import {fixture,ownerFixture} from './fixtures/portal.mjs';
import {handlePortal,issueToken} from '../portal/worker.mjs';
import {ownerProposalFollowup,ownerProposalSummary} from '../portal/owner-proposal.mjs';
const f=fixture(),owner=await ownerFixture(f.env),options={...f.options,fetcher:owner.fetcher};
async function admin(route,data,jwt=owner.jwt){return handlePortal(new Request(f.env.PUBLIC_ORIGIN+'/admin/marketing/studio/api/portal/'+route,{method:data?'POST':'GET',headers:{Origin:f.env.PUBLIC_ORIGIN,'X-VP-Admin':'1','Content-Type':'application/json','Cf-Access-Jwt-Assertion':jwt},body:data?JSON.stringify(data):undefined}),f.env,options);}
assert.equal(ownerProposalFollowup().title,'Prepare the proposal');assert.equal(ownerProposalFollowup({draftRevision:1}).title,'Proposal draft is private');
const content={title:'Synthetic follow-up',internalNotes:'PRIVATE-FOLLOWUP-NOTE',selection:{packageId:'essential-website',professionId:'visual-artists',localRequested:false,upgrades:[],recurringIds:[]}};
assert.equal((await admin('onboarding?project=alice',null,'')).status,401);
await admin('proposal-save',{projectId:'alice',revision:0,content});
let r=await admin('proposal-share',{projectId:'alice',revision:1});const first=(await r.json()).versionId;
const token=await issueToken(f.env,'alice','alice','fixture');r=await f.request('redeem','POST',{token:token.token});f.setCookie(r.headers.get('Set-Cookie').split(';')[0]);
for(const [action,title]of [['questions','Review customer questions'],['request-changes','Revise the proposal'],['ready-to-discuss','Discuss next steps']]){
 r=await f.request('proposal-response?project=alice','POST',{versionId:first,requestId:crypto.randomUUID(),action,message:'Synthetic '+action});assert.equal(r.status,200);
 const b=await (await admin('onboarding?project=alice')).json();assert.equal(ownerProposalFollowup(b.proposal).title,title);assert.equal(b.proposal.version.revision,1);assert.ok(!JSON.stringify(b.proposal).includes('PRIVATE-FOLLOWUP-NOTE'));
}
assert.match(ownerProposalFollowup(await ownerProposalSummary(f.env.STUDIO_DB,'alice')).detail,/not agreement acceptance/);
await admin('proposal-save',{projectId:'alice',revision:1,content:{...content,summary:'New private draft'}});let summary=await ownerProposalSummary(f.env.STUDIO_DB,'alice');assert.equal(ownerProposalFollowup(summary).privateChanges,true);assert.equal(summary.version.id,first);
r=await admin('proposal-share',{projectId:'alice',revision:2});const second=(await r.json()).versionId;summary=await ownerProposalSummary(f.env.STUDIO_DB,'alice');assert.equal(summary.response,null);assert.equal(ownerProposalFollowup(summary).title,'Waiting for customer feedback');
await admin('proposal-withdraw',{projectId:'alice',versionId:second,reason:'Synthetic withdrawal'});summary=await ownerProposalSummary(f.env.STUDIO_DB,'alice');assert.equal(summary.version.id,first,'older active shared version still governs follow-up');assert.equal(summary.response.action,'ready-to-discuss');
await admin('proposal-withdraw',{projectId:'alice',versionId:first,reason:'Synthetic withdrawal'});summary=await ownerProposalSummary(f.env.STUDIO_DB,'alice');assert.equal(summary.version.state,'withdrawn');assert.equal(summary.response,null);assert.equal(ownerProposalFollowup(summary).title,'Proposal withdrawn');
assert.equal((await ownerProposalSummary(f.env.STUDIO_DB,'bob')).version,null);assert.equal((await f.request('onboarding?project=alice')).status,404);
const count=f.sqlite.prepare('SELECT count(*) n FROM studio_portal_events').get().n;for(let i=0;i<3;i++)await ownerProposalSummary(f.env.STUDIO_DB,'alice');assert.equal(f.sqlite.prepare('SELECT count(*) n FROM studio_portal_events').get().n,count);assert.equal(f.sqlite.prepare("SELECT count(*) n FROM studio_portal_checklist WHERE state='complete'").get().n,0);
console.log('PASS owner-only proposal follow-up: current shared version, response ordering, private changes, replacement/withdrawal fallback, no old feedback on new versions, project separation, unchanged approvals/history and read-only summary.');
