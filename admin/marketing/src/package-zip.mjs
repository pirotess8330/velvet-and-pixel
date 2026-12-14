// Optional download wrapper only: the established three importer files are unchanged.
const text = new TextEncoder();
const crc = bytes => {let c=0xffffffff;for(const b of bytes){c^=b;for(let n=0;n<8;n++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
const join = parts => {const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){out.set(p,i);i+=p.length;}return out;};
export function packageZip(files,directory){
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(directory))throw Error('Invalid variant directory');
 const local=[],central=[];let offset=0;
 for(const [filename,body]of Object.entries(files)){
  if(!/^OUTREACH_TEMPLATE\.(html|txt)$|^CAMPAIGN_CONFIG\.json$/.test(filename))throw Error('Unexpected package file');
  const name=text.encode(directory+'/'+filename),data=text.encode(body),sum=crc(data),h=new Uint8Array(30),v=new DataView(h.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,sum,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);
  local.push(h,name,data);const c=new Uint8Array(46),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,33,true);w.setUint32(16,sum,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,name.length,true);w.setUint32(42,offset,true);central.push(c,name);offset+=h.length+name.length+data.length;
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer),count=Object.keys(files).length;e.setUint32(0,0x06054b50,true);e.setUint16(8,count,true);e.setUint16(10,count,true);e.setUint32(12,central.reduce((n,p)=>n+p.length,0),true);e.setUint32(16,offset,true);return join([...local,...central,end]);
}
