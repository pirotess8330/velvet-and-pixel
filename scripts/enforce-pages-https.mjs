import assert from 'node:assert/strict';

// Runs with the deployment job's scoped token. No credentials are stored or logged.
const repo = process.env.GITHUB_REPOSITORY;
assert.equal(repo, 'pirotess8330/velvet-and-pixel');
assert(process.env.GH_TOKEN, 'A scoped GitHub Actions token is required');
const endpoint = `https://api.github.com/repos/${repo}/pages`;
const headers = {Authorization:`Bearer ${process.env.GH_TOKEN}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
const response = await fetch(endpoint,{headers});
assert.equal(response.status,200,'Cannot inspect GitHub Pages settings');
const settings = await response.json();
assert.equal(settings.cname,'velvetandpixel.com','Refuse to modify another domain');
if(settings.https_enforced){
  console.log('HTTPS is already enforced.');
}else if(settings.https_certificate?.state !== 'approved'){
  if(process.argv.includes('--if-ready')) console.log('::notice::Domain certificate is still provisioning. Once approved, dispatch this workflow with https_only=true; no rebuild is needed.');
  else throw new Error('GitHub has not approved the domain certificate yet. No settings changed.');
}else{
  const result = await fetch(endpoint,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({https_enforced:true})});
  assert([200,204].includes(result.status),'Cannot enable HTTPS');
  console.log('HTTPS enforcement enabled for velvetandpixel.com.');
}
