// Readiness only: never prints a credential or changes account settings.
const names = ['CLOUDFLARE_API_TOKEN','CLOUDFLARE_ACCOUNT_ID','ACCESS_TEAM_DOMAIN','ACCESS_AUD'];
for (const name of names) console.log(name+': '+(process.env[name]?.trim()?'provided':'needed'));
console.log('Owner identity and WMS folder/signature defaults: already prepared privately.');
console.log('No deployment, DNS change or Google authorization performed.');
