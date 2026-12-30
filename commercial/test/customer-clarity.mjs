import assert from 'node:assert/strict';
import {customerProgress} from '../portal/customer-progress.mjs';
import {proposalPricing} from '../conversion/render.mjs';
import {estimate,proposedMilestones,catalog} from '../lib/pricing.mjs';
const get=(options,index=0)=>customerProgress(options)[index];
assert.match(get({}).message,/Fill in/);
assert.match(get({questionnaire:{answers:'{"summary":"Draft"}',state:'draft'}}).message,/Continue filling/);
assert.match(get({questionnaire:{state:'revision-requested'}}).message,/update and resubmit/);
assert.match(get({questionnaire:{state:'submitted',revision:2},review:{revision:1,decision:'reviewed'}}).message,/waiting for studio review/);
assert.equal(get({questionnaire:{state:'submitted',revision:2},review:{revision:2,decision:'reviewed'}}).complete,true);
assert.match(get({proposal:{state:'shared'}},1).message,/shared a proposal/);
assert.match(get({proposal:{state:'shared',action:'request-changes'}},1).message,/waiting for the studio to revise/);
assert.match(get({proposal:{state:'shared',action:'questions'}},1).message,/questions were sent/);
assert.match(get({proposal:{state:'shared',action:'ready-to-discuss'}},1).message,/ready to discuss/);
assert.match(get({proposal:{state:'withdrawn'}},1).message,/withdrawn/);
assert.match(get({},1).message,/Waiting for the studio/);
assert.match(get({},2).message,/Online signing is not available/);
assert.equal(get({},3).view,null);assert.equal(get({uploadsEnabled:true},3).view,'assets');
assert.match(get({},4).message,/does not request or collect payment/);
assert.match(get({items:[{item:'initial-payment',state:'complete'}]},4).message,/recorded your initial payment/);
assert.match(get({items:[{item:'initial-payment',state:'waived'}]},4).message,/not needed/);
assert.match(get({},5).message,/studio will confirm/);
const recurring=catalog.recurring.find(r=>r.name==='Website Care');
const e=estimate({packageId:'essential-website',professionId:'visual-artists',upgrades:[],recurringIds:[recurring.id]});
const html=proposalPricing({estimate:e,milestones:proposedMilestones(e.oneTimeCents)});
assert.match(html,/<tfoot>[\s\S]*Total estimated development/);
assert.match(html,/Payment requested today[\s\S]*\$0/);
assert.match(html,/not added to the development total/);
assert.match(html,/Deposit · \$150/);
assert.match(html,/Final · \$150/);
assert.match(html,/Website Care · \$50\/month/);
assert.ok(!html.includes('One-time development estimate'));
console.log('PASS customer progress state matrix; distinct development breakdown/total, separate recurring costs, no payment requested today and existing proposed payment stages.');

// Conditional proposal math uses the same canonical rates; it never grants eligibility.
const {fixture} = await import('./fixtures/portal.mjs');
const {pricingFor,validateProposal,formalBlockers} = await import('../conversion/model.mjs');
const f=fixture(), project='alice';
for(const [packageId,upgrades] of [['essential-website',[]],['professional-portfolio',[]],['essential-website',[{id:'search-setup',quantity:1}]],['complex-software',[]]]){
  const content=validateProposal({title:'Conditional pricing',selection:{packageId,professionId:'visual-artists',localRequested:true,upgrades,recurringIds:[]}});
  const pricing=await pricingFor(f.env.STUDIO_DB,project,content);
  assert.equal(pricing.eligibilityStatus,'pending');
  const local=pricing.localPricing;
  if(pricing.estimate.oneTimeCents!==null){
    assert.equal(local.standardBaseCents+local.standardLines.reduce((sum,l)=>sum+l.totalCents,0),local.standardTotalCents);
    assert.equal(local.standardTotalCents-local.discountCents,pricing.estimate.oneTimeCents);
  }else{assert.equal(local.discountCents,null);}
  assert.match(proposalPricing(pricing),/Spokane eligibility approval pending/);
  assert.ok(formalBlockers({content,pricing}).some(x=>x.includes('approval pending')));
}
assert.equal(f.sqlite.prepare('SELECT count(*) n FROM studio_eligibility_reviews').get().n,0);
// Historical snapshots without comparison metadata retain their original stored amounts.
assert.ok(!html.includes('Proposed Spokane'));
assert.match(html,/\$300/);
console.log('PASS conditional proposal package/add-on arithmetic, null scoped totals, pending formal-review blocker, no automatic eligibility grant, unchanged standard/historical rendering.');
