const encode = value => new TextEncoder().encode(value);
function base64(bytes) {
  let output = '';
  for(let i=0;i<bytes.length;i+=24576) output += btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
  return output;
}
const unbase64 = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
async function passwordKey(password,salt) {
  const material=await crypto.subtle.importKey('raw',encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:unbase64(salt)},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
const dataKey = value => crypto.subtle.importKey('raw',unbase64(value),'AES-GCM',false,['encrypt','decrypt']);
async function seal(value,key) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encode(JSON.stringify(value)));
  return {iv:base64(iv),data:base64(new Uint8Array(bytes))};
}
async function unlock(box,key) {
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:unbase64(box.iv)},key,unbase64(box.data));
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function gitHash(bytes) {
  const prefix=encode('blob '+bytes.length+'\0'), input=new Uint8Array(prefix.length+bytes.length);
  input.set(prefix);input.set(bytes,prefix.length);
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',input)),x=>x.toString(16).padStart(2,'0')).join('');
}