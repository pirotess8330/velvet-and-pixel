export const pushHtml = `<details id="phone-notifications"><summary>Phone notifications</summary><p>Enable alerts on this device for new project inquiries. Alerts contain a reference and private inbox link, without customer answers. Your browser's push service processes delivery information. Notifications may appear on your lock screen. Email notifications remain available separately.</p><p id="push-state" role="status">Checking notification support…</p><button id="push-enable" type="button" disabled>Enable on this device</button> <button id="push-test" type="button" disabled>Send a test notification</button> <button id="push-disable" type="button" disabled>Disable on this device</button><div id="push-devices"></div></details>`;
export const pushScript = String.raw`
(() => {
 const $=id=>document.getElementById(id),base='/admin/marketing/studio/api/push';
 let config,registration,deviceId;
 const say=text=>{$('push-state').textContent=text;};
 const request=async(path,body)=>{const response=await fetch(base+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json','X-VP-Admin':'1'}:{},body:body?JSON.stringify(body):undefined});const data=await response.json();if(!response.ok)throw Error(data.error||'Notification settings could not be saved.');return data;};
 const decode=value=>Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-value.length%4)%4)),c=>c.charCodeAt(0));
 const supported=isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
 const buttons=()=>{$('push-enable').disabled=!config?.configured||!supported||!!deviceId;$('push-test').disabled=!deviceId;$('push-disable').disabled=!deviceId;};
 async function activated(registration){
  const worker=registration.installing||registration.waiting;
  if(!worker||worker.state==='activated')return;
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('The notification update is still installing. Please reopen this page in a moment.')),15000);const check=()=>{if(worker.state==='activated'){clearTimeout(timer);resolve();}else if(worker.state==='redundant'){clearTimeout(timer);reject(Error('The notification update did not finish. Please reopen this page.'));}};worker.addEventListener('statechange',check);check();});
 }
 async function refresh(){
  config=await request('');
  if(!config.configured){say('Phone notifications are not configured yet. Your inbox and email are available separately.');return;}
  registration=await navigator.serviceWorker.getRegistration('/admin/marketing/studio/');
  if(registration){try{await registration.update();await activated(registration);}catch{/* Keep the existing subscription usable if an update is temporarily unavailable. */}}
  const subscription=await registration?.pushManager.getSubscription();
  // Subscription identifiers stay out of localStorage. Match only this device's endpoint hash.
  if(subscription){const result=await request('/device',{endpoint:subscription.endpoint});deviceId=result.deviceId;}
  $('push-devices').replaceChildren();
  for(const device of config.devices){
   const p=document.createElement('p');p.textContent=(device.id===deviceId?'This device':'Registered device')+' · enabled '+new Date(device.created_at).toLocaleDateString();
   const remove=document.createElement('button');remove.type='button';remove.textContent='Remove device';remove.onclick=()=>work(async()=>{await request('/unsubscribe',{deviceId:device.id});if(device.id===deviceId){await subscription?.unsubscribe();deviceId=null;}await refresh();});p.append(' ',remove);$('push-devices').append(p);
  }
  say(deviceId?'Enabled on this device. Send a test to check delivery.':Notification.permission==='denied'?'Notifications are blocked in browser settings. Allow them for this website to enable phone alerts.':'Enable notifications on each device where you want alerts.');buttons();
 }
 async function work(fn){for(const id of ['push-enable','push-test','push-disable'])$(id).disabled=true;try{await fn();}catch(error){say(error.message);}finally{buttons();}}
 $('push-enable').onclick=()=>work(async()=>{
  // Permission request is directly tied to the click, before asynchronous network work.
  const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('Allow notifications in your browser settings to enable this device.');
  registration=await navigator.serviceWorker.register('/admin/marketing/studio/sw.js',{scope:'/admin/marketing/studio/',updateViaCache:'none'});
  if(!registration.active)await new Promise((resolve,reject)=>{const worker=registration.installing||registration.waiting;if(!worker)return reject(Error('Notification worker is not ready. Try again.'));const timer=setTimeout(()=>reject(Error('Notification setup timed out. Try again.')),15000);worker.addEventListener('statechange',()=>{if(worker.state==='activated'){clearTimeout(timer);resolve();}},{once:false});});
  let subscription=await registration.pushManager.getSubscription();
  const wanted=decode(config.publicKey),existing=subscription?.options.applicationServerKey;
  if(subscription&&existing&&Array.from(new Uint8Array(existing)).join(',')!==Array.from(wanted).join(',')){await subscription.unsubscribe();subscription=null;}
  subscription||=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:wanted});
  const result=await request('/subscribe',subscription.toJSON());deviceId=result.deviceId;await refresh();
 });
 $('push-test').onclick=()=>work(async()=>{await request('/test',{deviceId});say('Test queued for this device. Check your notification tray. Delivery-service acceptance does not confirm that it appeared on your phone.');});
 $('push-disable').onclick=()=>work(async()=>{await request('/unsubscribe',{deviceId});await (await registration?.pushManager.getSubscription())?.unsubscribe();deviceId=null;await refresh();});
 if(!supported){say('Open this page in a browser that supports push notifications. On iPhone or iPad, add the website to your Home Screen and open it there.');return;}
 work(refresh);
})();`;
export const pushServiceWorker = String.raw`
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
function destination(value){try{const url=new URL(value,self.location.origin);if(url.origin===self.location.origin&&url.pathname.startsWith('/admin/marketing/studio/'))return url.href;}catch{}return self.location.origin+'/admin/marketing/studio/';}
self.addEventListener('push',event=>{let message={};try{message=event.data.json();}catch{}event.waitUntil(self.registration.showNotification(String(message.title||'Velvet & Pixel studio').slice(0,150),{body:String(message.body||'Open your private inquiry inbox.').slice(0,500),tag:String(message.id||'studio').slice(0,150),icon:'/logo-icon-180.png',badge:'/notifications/studio-badge-v1.png',data:{url:destination(message.url)}}));});
self.addEventListener('notificationclick',event=>{event.notification.close();const url=destination(event.notification.data?.url);event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async clients=>{for(const client of clients)if(client.url===url&&'focus' in client)return client.focus();return self.clients.openWindow(url);}));});
// No fetch handler: private workspace pages and inquiry answers are never cached.
`;
