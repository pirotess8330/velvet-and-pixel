import { ownerProposalFollowup } from "./owner-proposal.mjs";
import { steps, choiceLabel } from "./questionnaire.mjs";
export const checks = {
  "commercial-approval": [
    "Decide whether to take the project",
    "Record your decision to move ahead with this customer.",
  ],
  "local-eligibility": [
    "Check local business pricing eligibility",
    "Only needed if this customer requests Spokane local business pricing. Record an eligibility decision in Studio HQ; this checklist alone does not approve a discount.",
  ],
  scope: [
    "Confirm what you will build",
    "Agree on the work included and anything outside the project.",
  ],
  quote: [
    "Review the proposed price",
    "Check the scoped price before preparing a formal quote. A discussion draft is not a binding quote.",
  ],
  "payment-milestones": [
    "Plan the payment stages",
    "Review the payment schedule for the eventual approved agreement.",
  ],
  "cancellation-schedule": [
    "Review cancellation arrangements",
    "Use approved agreement terms when available; do not invent terms here.",
  ],
  "tax-review": [
    "Review applicable tax",
    "Confirm the appropriate treatment before a formal quote or invoice.",
  ],
  agreement: [
    "Arrange the project agreement",
    "Formal agreement acceptance is not activated in this preview.",
  ],
  "initial-payment": [
    "Confirm initial payment",
    "Record confirmation only after an actual authorized payment. This portal does not take payments.",
  ],
  "business-information": [
    "Check the business details",
    "Review the business name, location and contact information supplied by the customer.",
  ],
  "brand-assets": [
    "Review branding files",
    "Check the supplied logo and other needed branding files.",
  ],
  content: [
    "Confirm the project content",
    "Check whether the customer has provided the text and imagery needed to begin.",
  ],
  "existing-technology": [
    "Review existing systems",
    "Identify any website, domain, hosting or software that affects this project.",
  ],
  "secure-access": [
    "Arrange secure access, if needed",
    "Use an appropriate secure transfer method. Never put passwords, recovery codes or private API keys in these notes.",
  ],
  requirements: [
    "Review the customer questionnaire",
    "Read the submitted answers and resolve missing information. A saved draft is not a submission.",
  ],
  "privacy-security": [
    "Review privacy and security needs",
    "Identify personal or sensitive information the proposed software would handle and any further assessment needed.",
  ],
  "acceptance-criteria": [
    "Agree how completion will be checked",
    "Describe what the customer will review to confirm the work is complete.",
  ],
  "portfolio-permissions": [
    "Confirm portfolio permissions",
    "Record the applicable permission or restriction. Completing this check does not publish customer work.",
  ],
  "ongoing-services": [
    "Confirm optional ongoing services",
    "Discuss hosting, maintenance or SEO only if relevant. These are optional and do not activate a subscription.",
  ],
};
export const groups = [
  [
    "Decide & scope",
    [
      "commercial-approval",
      "business-information",
      "requirements",
      "local-eligibility",
      "scope",
    ],
  ],
  [
    "Content & access",
    ["brand-assets", "content", "existing-technology", "secure-access"],
  ],
  [
    "Agreement & payment",
    [
      "quote",
      "payment-milestones",
      "cancellation-schedule",
      "tax-review",
      "agreement",
      "initial-payment",
    ],
  ],
  [
    "Ready to build",
    [
      "privacy-security",
      "acceptance-criteria",
      "portfolio-permissions",
      "ongoing-services",
    ],
  ],
];
export const ownerGuideScript = String.raw`
const questionSteps=${JSON.stringify(steps)},choiceNames=${JSON.stringify(Object.fromEntries(steps.flatMap((s) => s.fields.flatMap((f) => f.options.map((v) => [v, choiceLabel(v)])))))},checkLabels=${JSON.stringify(checks)},checkGroups=${JSON.stringify(groups)};
let ownerData=null,activePanel='overview',checkGroup=0;
function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
const ownerProposalFollowup=${ownerProposalFollowup.toString()};
let proposalFollowupRequest=0,proposalHistoryRequest=0;
async function openProposalFollowup(){const project=current?.id;if(!project)return;const request=++proposalHistoryRequest;ownerPanel('proposal');const data=await api('proposal?project='+encodeURIComponent(project));if(current?.id!==project||request!==proposalHistoryRequest)return;renderProposalHistory(data,project);const state=ownerProposalFollowup(ownerData?.proposal);if(state.history){el('proposal-history').open=true;el('proposal-history').scrollIntoView({block:'start'});el('proposal-history').querySelector('summary').focus();}}
function renderProposalFollowup(summary){const box=el('proposal-followup');box.hidden=typeof customerPortalActive!=='undefined'&&!customerPortalActive;if(box.hidden)return;const state=ownerProposalFollowup(summary);el('proposal-followup-title').textContent=state.title;el('proposal-followup-detail').textContent=state.detail;const message=summary?.version?.state==='shared'?summary.response?.message:'';el('proposal-followup-message').textContent=message?'Latest customer message: '+message:'';el('proposal-followup-message').hidden=!message;el('proposal-followup-open').textContent=state.history?'Read shared proposal and feedback':'Open proposal builder';el('proposal-followup-open').onclick=run(openProposalFollowup);}
async function refreshOwnerProposalFollowup(){const project=current?.id;if(!project)return;const request=++proposalFollowupRequest;el('proposal-followup-refresh').disabled=true;el('proposal-followup-status').textContent='Checking current proposal status…';try{const data=await api('onboarding?project='+encodeURIComponent(project));if(current?.id!==project||request!==proposalFollowupRequest)return;ownerData.proposal=data.proposal;renderProposalFollowup(data.proposal);renderOwnerNextAction(ownerData);el('proposal-followup-status').textContent='Proposal status updated. Your draft fields were kept unchanged.';}catch(e){if(current?.id!==project||request!==proposalFollowupRequest)return;el('proposal-followup-status').textContent='Could not refresh proposal status. The displayed status may be out of date: '+e.message;throw e;}finally{if(request===proposalFollowupRequest)el('proposal-followup-refresh').disabled=false;}}
el('proposal-followup-refresh').onclick=run(refreshOwnerProposalFollowup);
function ownerPanel(name,focus=true){activePanel=name;for(const p of document.querySelectorAll('[data-owner-panel]'))p.hidden=p.dataset.ownerPanel!==name;for(const b of document.querySelectorAll('[data-owner-view]'))b.setAttribute('aria-current',b.dataset.ownerView===name?'page':'false');if(focus){const h=document.querySelector('[data-owner-panel="'+name+'"] h2');if(h){h.tabIndex=-1;h.focus();}}}
for(const button of document.querySelectorAll('[data-owner-view]'))button.onclick=run(async()=>{ownerPanel(button.dataset.ownerView);if(button.dataset.ownerView==='overview')await refreshOwnerProposalFollowup();});
function readableAnswers(target,answers){target.replaceChildren();let count=0;for(const step of questionSteps){const fields=step.fields.filter(f=>{const v=answers[f.id];return Array.isArray(v)?v.length:typeof v==='string'&&v.trim();});if(!fields.length)continue;const section=node('section'),heading=node('h3',step.title),dl=node('dl');for(const f of fields){const value=answers[f.id];dl.append(node('dt',f.label),node('dd',Array.isArray(value)?value.map(v=>choiceNames[v]||v).join(', '):choiceNames[value]||value));count++;}section.append(heading,dl);target.append(section);}if(!count)target.append(node('p','No questionnaire answers yet. Invite the customer to tell you about their project.'));}
function showCheck(){const item=el('checklist').elements.namedItem('item').value,entry=ownerData?.checklist.find(c=>c.item===item);el('check-help').textContent=checkLabels[item]?.[1]||'';el('checklist').elements.namedItem('state').value=entry?.state||'pending';el('checklist').elements.namedItem('evidence').value=entry?.evidence||'';}
function renderChecks(){const previous=el('checklist').elements.namedItem('item').value;el('check-group-label').textContent='Step '+(checkGroup+1)+' of '+checkGroups.length+' · '+checkGroups[checkGroup][0];options('check-item',checkGroups[checkGroup][1].map(id=>({id})),r=>checkLabels[r.id][0]);if(checkGroups[checkGroup][1].includes(previous))el('check-item').value=previous;showCheck();el('check-previous').disabled=checkGroup===0;el('check-next').disabled=checkGroup===checkGroups.length-1;el('checklist-list').replaceChildren();for(const id of checkGroups[checkGroup][1]){const c=ownerData?.checklist.find(x=>x.item===id),button=node('button',checkLabels[id][0]+' — '+({complete:'Done',waived:'Not needed',pending:'Not yet done'}[c?.state]||'Not yet done'));button.type='button';button.onclick=()=>{el('check-item').value=id;showCheck();el('check-item').focus();};const li=node('li');li.append(button);el('checklist-list').append(li);}}
el('check-item').onchange=showCheck;el('check-previous').onclick=()=>{checkGroup--;renderChecks();};el('check-next').onclick=()=>{checkGroup++;renderChecks();};

function renderLinkedInquiry(b,answers){const source=el('source-inquiry');source.replaceChildren();source.hidden=!b.inquiry;const active=typeof customerPortalActive==='undefined'||customerPortalActive;el('proposal-request').closest('details').querySelector('summary').textContent='Read their questionnaire answers';if(active)el('proposal-request-help').textContent='The answers below come from their questionnaire. A draft may still change. Use them as a reference while you prepare the proposal.';el('proposal-use-request').hidden=!active;el('proposal-request').closest('details').hidden=!active;if(b.inquiry){const link=node('a','Read the original inquiry');link.href='/admin/marketing/studio/#'+encodeURIComponent(b.inquiry.id);source.append(link);if(!answers.summary){const inquiry=JSON.parse(b.inquiry.payload),target=el('proposal-request'),dl=node('dl');target.replaceChildren();for(const [key,label]of Object.entries({name:'Customer',businessName:'Business',email:'Reply email',location:'Location',website:'Website',description:'Original project brief',budget:'Budget',timeline:'Timing'}))if(inquiry[key])dl.append(node('dt',label),node('dd',inquiry[key]));target.append(dl);target.closest('details').querySelector('summary').textContent='Read the original inquiry';el('proposal-request-help').textContent='This is the original inquiry linked to this project. Review it, then copy its project description into your proposal overview when ready.';el('proposal-use-request').hidden=false;target.closest('details').hidden=false;}}else if(!active)el('proposal-request-help').textContent='Use the inquiry you received by email as your reference. In Define the work, enter the project overview and scope you want to propose.';}

function renderOwnerData(b){ownerData=b;const q=b.questionnaire,answers=JSON.parse(q?.answers||'{}');const submitted=q?.state==='submitted',reviewable=b.submissions.filter(s=>submitted&&s.revision===q.revision);el('questionnaire-state').textContent=!q?'No questionnaire yet':submitted?'Ready for your review':q.state==='revision-requested'?'Changes requested — waiting for the customer':'Customer is still completing their questionnaire';const alreadyReviewed=reviewable.length&&b.reviews?.find(r=>r.submission_id===reviewable[0].id)?.decision==='reviewed';if(alreadyReviewed)el('questionnaire-state').textContent='You have reviewed this submitted questionnaire.';el('review').hidden=!reviewable.length;el('review-empty').hidden=!!reviewable.length;el('review-empty').textContent=submitted?'No current submission is available for review.':'There is nothing to approve yet. Saved answers below can help you prepare, but the customer has not submitted this draft for review.';readableAnswers(el('questionnaire'),answers);readableAnswers(el('proposal-request'),answers);renderLinkedInquiry(b,answers);options('submission',reviewable,s=>'Customer questionnaire · submitted '+new Date(s.created_at*1000).toLocaleString());
const pending=b.assets.filter(a=>a.state==='quarantined');el('asset-review').hidden=!pending.length;el('asset-empty').hidden=!!pending.length;el('asset-empty').textContent='No files need your review.';options('asset',pending,a=>a.filename);el('assets').replaceChildren();if(!b.assets.length)el('assets').append(node('li','No files uploaded yet. The customer can add files from Project assets in their portal.'));for(const a of b.assets){const li=node('li'),title=node('strong',a.filename),p=node('p',({quarantined:'Uploaded · waiting for your review',approved:'Uploaded · approved for customer download',rejected:'Uploaded · rejected',uploading:'Upload in progress'}[a.state]||a.state)+' · '+a.category.replaceAll('-',' ')+' · '+Math.ceil(a.size/1024)+' KB');li.append(title,p);if(a.state!=='uploading'){const aLink=node('a',a.state==='quarantined'?'Download to review':'Download file');aLink.href=base+'/download?project='+encodeURIComponent(current.id)+'&asset='+encodeURIComponent(a.id);li.append(aLink);}el('assets').append(li);}
el('invitations').replaceChildren();el('invitation-count').textContent='Invitation history ('+b.invitations.length+')';const active=b.invitations.filter(i=>!i.revoked_at&&!i.consumed_at&&i.expires_at>Date.now()/1000);el('invitation-state').textContent=active.length?active.length+' unused sign-in link(s). Older links are listed in history.':'No unused invitation is waiting. Create one when you are ready to invite the customer.';for(const inv of b.invitations){const li=node('li',new Date(inv.created_at*1000).toLocaleString()+' · '+(inv.revoked_at?'Cancelled':inv.consumed_at?'Used':inv.expires_at<Date.now()/1000?'Expired':'Not used yet')+(inv.created_by==='sample-preview'?' · Preview test link':''));if(active.includes(inv)){const button=node('button','Cancel this unused link');button.type='button';button.onclick=run(async()=>{await api('revoke-invitation',{projectId:current.id,reference:inv.reference});await refresh();});li.append(' ',button);}el('invitations').append(li);}
el('history').replaceChildren();for(const h of b.history){const li=node('li',new Date(h.created_at*1000).toLocaleString()+' · '+h.kind.replaceAll('-',' '));el('history').append(li);}renderChecks();
renderProposalFollowup(b.proposal);renderOwnerNextAction(b);
}
function renderOwnerNextAction(b){const q=b.questionnaire,answers=JSON.parse(q?.answers||'{}'),submitted=q?.state==='submitted',reviewable=b.submissions.filter(s=>submitted&&s.revision===q.revision),alreadyReviewed=reviewable.length&&b.reviews?.find(r=>r.submission_id===reviewable[0].id)?.decision==='reviewed',pending=b.assets.filter(a=>a.state==='quarantined');let next='Read the customer request',detail='Use the saved questionnaire to understand what they need.',panel='requirements';if(!q||(!b.invitations.length&&!Object.keys(answers).length)){next='Invite the customer';detail='Create a private link when you are ready for them to complete their questionnaire.';panel='overview';}else if(submitted&&!alreadyReviewed){next='Review the submitted questionnaire';detail='Read their answers, then record your review or ask for changes.';}else if(pending.length&&(typeof portalUploadsActive==='undefined'||portalUploadsActive)){next='Review uploaded files';detail=pending.length+' file(s) are waiting for you. Download and check them before approving.';panel='files';}else if(q?.state==='draft'){next='Customer questionnaire is in progress';detail='You can read their draft now or begin preparing a proposal. There is nothing to approve yet.';}else{next='Prepare the proposal';detail='Work through the guided draft, check pricing and preview what the customer will see.';panel='proposal';}if(typeof customerPortalActive!=='undefined'&&!customerPortalActive){next='Prepare the proposal';detail='Use the saved project inquiry to describe the scope and preliminary price. Save privately, preview it and record your preparation checks.';panel='proposal';}const followup=ownerProposalFollowup(b.proposal);const portalActive=typeof customerPortalActive==='undefined'||customerPortalActive;if(portalActive&&(followup.attention||(panel==='proposal'&&b.proposal?.version))){next=followup.title;detail=followup.detail;panel='proposal';}el('next-title').textContent=next;el('next-detail').textContent=detail;el('next-action').textContent=panel==='proposal'&&followup.history?'Read proposal and customer feedback':panel==='overview'?'Go to invitation controls':'Open '+({requirements:'customer requirements',files:'file review',proposal:'proposal builder'}[panel]);el('next-action').onclick=run(async()=>{if(panel==='proposal'&&followup.history){await openProposalFollowup();return;}ownerPanel(panel);if(panel==='overview')el('invite').focus();});el('project-summary').textContent=(JSON.parse(current.profile).title||current.id)+' · '+(current.name||'Customer project');}
`;
