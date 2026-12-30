// Owner-only projection. Reads existing records; never changes response/approval state.
export async function ownerProposalSummary(db, project) {
  const [draft, version] = await Promise.all([
    db.prepare('SELECT revision FROM studio_proposal_drafts WHERE project_id=?').bind(project).first(),
    db.prepare("SELECT v.id,v.draft_revision AS revision,p.state FROM studio_proposal_versions v JOIN studio_proposal_publications p ON p.version_id=v.id WHERE v.project_id=? ORDER BY CASE p.state WHEN 'shared' THEN 0 ELSE 1 END,v.created_at DESC,v.rowid DESC LIMIT 1").bind(project).first(),
  ]);
  const response = version?.state === 'shared'
    ? await db.prepare('SELECT action,message,created_at FROM studio_proposal_responses WHERE version_id=? ORDER BY created_at DESC,rowid DESC LIMIT 1').bind(version.id).first() : null;
  return {draftRevision:draft?.revision || 0,version:version || null,response};
}
export function ownerProposalFollowup(summary = {}) {
  const {version,response,draftRevision=0}=summary;
  const privateChanges=!!version && draftRevision > version.revision;
  const extra=privateChanges?' Newer draft changes are private until you deliberately share a new version.':'';
  if(version?.state==='shared') {
    const replies={
      questions:['Review customer questions','The customer has questions about proposal revision '+version.revision+'. Read their feedback and follow up.'],
      'request-changes':['Revise the proposal','The customer requested changes to proposal revision '+version.revision+'. Review the request, edit privately, then preview before sharing a replacement.'],
      'ready-to-discuss':['Discuss next steps','The customer is ready to discuss proposal revision '+version.revision+'. Follow up about scope and the next steps. This is not agreement acceptance or payment authorization.'],
    };
    const reply=replies[response?.action];
    return {title:reply?.[0] || 'Waiting for customer feedback',detail:(reply?.[1] || 'Proposal revision '+version.revision+' is shared. The customer has not submitted feedback on this version.')+extra,attention:!!reply,history:true,privateChanges};
  }
  if(version)return {title:'Proposal withdrawn',detail:'No proposal version is currently shared. Review your private draft before sharing a replacement.',attention:false,history:true,privateChanges};
  return {title:draftRevision?'Proposal draft is private':'Prepare the proposal',detail:draftRevision?'Your draft has not been shared with the customer. Review its scope and pricing, then preview it before sharing.':'Describe the work, review pricing and preview what the customer will see.',attention:false,history:false,privateChanges:false};
}
