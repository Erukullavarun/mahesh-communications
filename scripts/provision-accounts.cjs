// Provision a fresh project only. Supply passwords as private environment values.
// Outputs salted verifiers rather than plaintext. Run the resulting SQL privately.
// For the connected Mahesh project the accounts are already created.
const crypto=require('node:crypto');
const entries=[['admin',process.env.MAHESH_OWNER_PASSWORD],['staff1',process.env.MAHESH_STAFF_PASSWORD]];
if(entries.some(([,p])=>typeof p!=='string'||p.length<16||p.length>128)||entries[0][1]===entries[1][1])throw Error('Set two distinct private passwords of at least 16 characters.');
const rows=entries.map(([u,p])=>{const salt=crypto.randomBytes(32).toString('hex'),hash=crypto.scryptSync(p,salt,64).toString('hex');return "('"+u+"','"+salt+"','"+hash+"')";});
console.log('INSERT INTO mahesh.mc_users(username,salt,hash) VALUES '+rows.join(',')+' ON CONFLICT(username) DO NOTHING;');
