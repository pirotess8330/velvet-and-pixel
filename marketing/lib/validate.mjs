import fs from 'node:fs';
import assert from 'node:assert/strict';
import Ajv from 'ajv/dist/2020.js';

const ajv = new Ajv({allErrors:true, strict:true});
ajv.addFormat('https-url', value => {
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password && !/\s/.test(value); }
  catch { return false; }
});
ajv.addFormat('iso-date', value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value);
const schema = JSON.parse(fs.readFileSync(new URL('../product-manifest.schema.json', import.meta.url)));
const validate = ajv.compile(schema);

export function imageReferences(value) {
  if (!value || typeof value !== 'object') return [];
  if (value.assetId && value.mimeType) return [value];
  return Object.values(value).flatMap(imageReferences);
}

export function validateProduct(product, media) {
  assert(validate(product), ajv.errorsText(validate.errors, {separator:'\n'}));
  if (product.defaultCampaignVariant) assert(Object.hasOwn(product.campaignVariants || {}, product.defaultCampaignVariant), 'Default variant must exist');
  if (media) for (const image of imageReferences(product)) {
    const asset = media.assets.find(a => a.id === image.assetId);
    assert(asset, `Unknown asset ${image.assetId}`);
    for (const field of ['url','width','height','mimeType']) assert.equal(image[field], asset[field], `${image.assetId}.${field} differs from hosted media`);
  }
  return product;
}

const validateVariables = ajv.compile(JSON.parse(fs.readFileSync(new URL('../consumer-variables.schema.json',import.meta.url))));
export function validateConsumerVariables(variables) {
  assert(validateVariables(variables), ajv.errorsText(validateVariables.errors));
}
