"""Reproduce approved derivatives without changing the PNG masters or historical web files.
Usage: python scripts/optimize-design-concepts.py /private/master-directory [--update-manifest]
New concepts require approved catalog/source records and new versioned output paths.
"""
import hashlib,io,json,sys
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parent.parent
sources=root/'scripts/design-concept-sources.json'
manifest=json.loads(sources.read_text());catalog=json.loads((root/'src/data/design-concepts/catalog.json').read_text())
approved={c['id'] for c in catalog['concepts'] if c['status']=='approved' and c['kind']=='illustrative-design-concept'}
source_dir=Path(sys.argv[1]);update='--update-manifest' in sys.argv[2:]
for asset in manifest['assets']:
 if asset['conceptId'] not in approved:continue
 master=source_dir/asset['master']['name'];raw=master.read_bytes();assert hashlib.sha256(raw).hexdigest()==asset['master']['sha256'],master
 original=Image.open(master);original.load();image=original.convert('RGBA' if 'A' in original.getbands() else 'RGB')
 for derivative in asset['webDerivatives']:
  assert derivative['path'].startswith('/images/design-concepts/'),derivative['path']
  target=root/'public'/derivative['path'].lstrip('/');width=derivative['width'];height=round(image.height*width/image.width)
  assert width<=image.width and height==derivative['height']
  if target.exists() and derivative.get('sha256'):
   existing=target.read_bytes();assert hashlib.sha256(existing).hexdigest()==derivative['sha256'],'Historical derivative changed; create a new versioned path.'
   decoded=Image.open(io.BytesIO(existing));decoded.load();assert decoded.size==(width,height)
   if derivative['lossless']:assert decoded.convert('RGBA').tobytes()==image.convert('RGBA').tobytes(),'Full-size decoded pixels differ.'
   continue
  resized=image if derivative['lossless'] else image.resize((width,height),Image.Resampling.LANCZOS)
  options={'icc_profile':original.info['icc_profile']} if original.info.get('icc_profile') else {}
  buffer=io.BytesIO()
  if derivative.get('format')=='jpeg':
   assert not derivative['lossless']
   if 'A' in image.getbands():assert image.getchannel('A').getextrema()==(255,255),'JPEG requires an opaque approved master; do not invent a background.'
   resized.convert('RGB').save(buffer,'JPEG',quality=90,subsampling=0,optimize=True,progressive=True,**options)
  else:resized.save(buffer,'WEBP',lossless=derivative['lossless'],quality=100 if derivative['lossless'] else 88,method=6,exact=True,**options)
  data=buffer.getvalue();digest=hashlib.sha256(data).hexdigest()
  if derivative.get('sha256') and digest!=derivative['sha256']:raise ValueError('Encoder/source differs from pinned derivative; create a new versioned path rather than overwrite '+str(target))
  if target.exists():assert target.read_bytes()==data,'Historical web file differs; use a new versioned path.'
  else:target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
  decoded=Image.open(io.BytesIO(data));decoded.load();assert decoded.size==(width,height)
  if derivative['lossless']:assert decoded.convert('RGBA').tobytes()==image.convert('RGBA').tobytes(),'Full-size decoded pixels differ.'
  if update:derivative.update(bytes=len(data),sha256=digest)
if update:
 sources.write_text(json.dumps(manifest,indent=2)+'\n')
 email_path=root/'public/images/design-concepts/email-thumbnails.json'
 email=json.loads(email_path.read_text())
 records=[]
 for concept in catalog['concepts']:
  if concept['id'] not in approved:continue
  thumbnail=next(d for a in manifest['assets'] if a['conceptId']==concept['id'] for d in a['webDerivatives'] if d['path']==concept['image']['emailThumbnail'])
  profession=concept['professionIds'][0];origin='https://velvetandpixel.com'
  records.append(dict(id=concept['id'],title=concept['title'],professionIds=concept['professionIds'],imageUrl=origin+thumbnail['path'],width=thumbnail['width'],height=thumbnail['height'],bytes=thumbnail['bytes'],alt=concept['image']['alt'],conceptUrl=origin+'/portfolio/design-concepts/'+concept['id']+'/',collectionUrl=origin+'/portfolio/design-concepts/professions/'+profession+'/',inquiryUrl=origin+'/start-a-project/?profession='+profession+'&concept='+concept['id']))
 email['concepts']=records
 email_path.write_text(json.dumps(email,ensure_ascii=False,indent=2)+'\n')
print('Verified approved source checksums, immutable derivatives and pixel-identical full-size previews. Original masters unchanged.')
