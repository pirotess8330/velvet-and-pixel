import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import {fixture} from './fixtures/portal.mjs';
import {handlePortal} from '../portal/worker.mjs';
import {runLaunchCheck,launchCheckPlan} from '../scripts/portal-launch-check.mjs';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'portal-launch-test-'));
const f=fixture();f.env.PORTAL_UPLOADS_ENABLED='false';
const config=ts.parseConfigFileTextToJson('wrangler.jsonc',fs.readFileSync('admin/marketing/wrangler.jsonc','utf8')).config;
config.vars.PORTAL_ENABLED='true';
fs.mkdirSync(path.join(root,'commercial/data'),{recursive:true});fs.mkdirSync(path.join(root,'admin/marketing'),{recursive:true});
fs.writeFileSync(path.join(root,'admin/marketing/wrangler.jsonc'),JSON.stringify(config));
const manifest=path.join(root,'commercial/data/portal-launch-check.json');
fs.writeFileSync(manifest,JSON.stringify({enabled:true,id:'portal-launch-synthetic-fixture'}));
const env={WORKERS_CI:'1',WORKERS_CI_BRANCH:'main',WORKERS_CI_COMMIT_SHA:'a'.repeat(40),WORKERS_CI_BUILD_UUID:'a'.repeat(8)+'-'+ 'b'.repeat(4)+'-'+ 'c'.repeat(4)+'-'+ 'd'.repeat(4)+'-'+ 'e'.repeat(12)};
const calls=[],logs=[];
function execute(_command,args,options){
 assert.equal(options.cwd,root);assert.ok(args.includes('--remote'));assert.equal(args[args.indexOf('--config')+1],'admin/marketing/wrangler.jsonc');
 assert.ok(args.includes('--command'));assert.ok(!args.includes('--file'));
 const sql=args[args.indexOf('--command')+1];calls.push(sql);
 assert.ok(!/DROP |DELETE |ALTER |TRIGGER /i.test(sql));
 const results=/^SELECT/.test(sql)?f.sqlite.prepare(sql).all(): (f.sqlite.exec(sql),[]);
 return JSON.stringify([{success:true,results}]);
}
async function fetcher(url,init={}){
 assert.equal(new URL(url).origin,'https://velvetandpixel.com');
 if(new URL(url).pathname==='/privacy/website/')return new Response('Version 1.2');
 const headers=new Headers(init.headers);headers.set('Origin',f.env.PUBLIC_ORIGIN);headers.set('CF-Connecting-IP','192.0.2.100');
 return handlePortal(new Request(f.env.PUBLIC_ORIGIN+new URL(url).pathname+new URL(url).search,{...init,headers}),f.env,f.options);
}
try{
 assert.equal(launchCheckPlan(root,{}),null);
 assert.equal(launchCheckPlan(root,{...env,WORKERS_CI_BRANCH:'preview'}),null);
 assert.throws(()=>launchCheckPlan(root,{...env,WORKERS_CI_COMMIT_SHA:'bad'}));
 const result=await runLaunchCheck({root,env,execute,fetcher,log:s=>logs.push(s)});
 assert.equal(result.passed,true);
 const customer='portal-launch-synthetic-fixture';
 assert.equal(f.sqlite.prepare('SELECT count(*) n FROM studio_portal_submissions WHERE customer_id=?').get(customer).n,1);
 assert.equal(f.sqlite.prepare('SELECT count(*) n FROM studio_proposal_responses WHERE customer_id=?').get(customer).n,1);
 assert.equal(f.sqlite.prepare('SELECT count(*) n FROM studio_portal_sessions WHERE customer_id=? AND revoked_at IS NULL').get(customer).n,0);
 assert.equal(f.sqlite.prepare('SELECT state FROM studio_portal_memberships WHERE customer_id=?').get(customer).state,'revoked');
 assert.equal(f.sqlite.prepare('SELECT state FROM studio_proposal_publications WHERE version_id=?').get(customer+'-version').state,'withdrawn');
 assert.equal(f.sqlite.prepare("SELECT state FROM studio_portal_memberships WHERE customer_id='alice'").get().state,'active');
 const before=calls.length;
 assert.equal((await runLaunchCheck({root,env,execute,fetcher,log:s=>logs.push(s)})).previouslyPassed,true);
 assert.equal(calls.length,before+1);
 assert.ok(logs.every(s=>!s.includes('__Host-')&&!s.includes('PRIVATE-LAUNCH-NOTE')));
 const unavailable=async()=>new Response(JSON.stringify({enabled:false,uploadsEnabled:false,emailEnabled:false}));
 const beforeDisabled=calls.length;
 await assert.rejects(runLaunchCheck({root,env,execute,fetcher:unavailable,log:()=>{}}),/preflight/);
 assert.equal(calls.length,beforeDisabled);
 fs.writeFileSync(manifest,JSON.stringify({enabled:false}));
 assert.equal((await runLaunchCheck({root,env,execute,fetcher,log:()=>{}})).run,false);
 console.log('PASS native-only scoped live verifier: real handlers/persistence, single-use sign-in, one submission/response on retry, private notes, fixture-only revocation/withdrawal, durable no-repeat receipt, no email/payment/upload or secret logging.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
