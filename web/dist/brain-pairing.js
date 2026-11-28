// A 64-bit, session-specific pairing code. Never send the code to the relay:
// derive independent room routing and AES key material locally on each device.
export function normalizeClassCode(value){
 const code=String(value).replace(/[\s-]/g,'').toUpperCase();
 return /^[0-9A-F]{16}$/.test(code)?code:null;
}
export const formatClassCode=value=>value.match(/.{1,4}/g).join('-');
export function newClassCode(){return [...crypto.getRandomValues(new Uint8Array(8))].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();}
export async function roomFromClassCode(value){
 const code=normalizeClassCode(value);if(!code)return null;
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('human-atlas-brain-class-v1:'+code));
 const hex=[...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,'0')).join('');
 return {room:hex.slice(0,24),key:hex.slice(24,56)};
}
