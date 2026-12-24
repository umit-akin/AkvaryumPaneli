const assert=require('node:assert/strict');
const fs=require('node:fs');
const Store=new Function(fs.readFileSync(__dirname+'/panel-store.js','utf8')+'\nreturn UmitPanelStore;')();
const mock=require('./mock-server.cjs')();
let local=new Map(), applied;
global.localStorage={getItem:k=>local.get(k),removeItem:k=>local.delete(k)};
const key='akvaryum-panel-v21:test';
const legacy={background:'custom',uploads:[{src:'data:image/jpeg;base64,AAAA'}]};
local.set(key,JSON.stringify(legacy));
function client(){const c=new Store(key,Store.legacy(key),s=>{applied=s});c.bind(mock);return c}
(async()=>{
 const one=client();await one.pending;
 assert.equal(one.revision,1);assert.deepEqual(applied,legacy);assert.equal(local.has(key),false);
 local.clear();
 const two=client();await two.pending;
 assert.deepEqual(applied,legacy);assert.equal(two.revision,1);
 await one.write({background:'iwagumi'},1);
 await assert.rejects(two.write({background:'default'},1),/başka bir oturumda/);
 await two.refresh(true);assert.equal(two.revision,2);assert.deepEqual(applied,{background:'iwagumi'});
 mock.fail=true;await assert.rejects(two.write({background:'other'},2),/Disk hatası/);
 assert.equal(two.revision,2);assert.deepEqual(applied,{background:'iwagumi'});
 mock.fail=false;await two.write(null,2);assert.equal(two.revision,3);
 local.set(key,JSON.stringify(legacy));
 const three=client();await three.pending;assert.equal(three.revision,3);assert.equal(applied,null);
 mock.user.is_admin=false;await assert.rejects(three.write({background:'other'},3),/Yönetici/);
 const bad=new Store('isi-paneli-v1:test',null,()=>{});bad.bind({callWS:async()=>{throw Error('unknown_command')}});await bad.pending;
 assert.equal(bad.ready,false);assert.match(bad.message(),/sunucu|Sunucu/);await assert.rejects(bad.write({},0),/deposu/);
 console.log('Client: migration, cross-device restore, conflicts, errors, reset tombstone, access rights OK');
})().catch(e=>{console.error(e);process.exitCode=1});
