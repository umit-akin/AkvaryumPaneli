const assert=require('node:assert/strict');
const store=new Map();let quota=false;let confirm=true;
global.localStorage={getItem:id=>store.get(id)??null,setItem:(id,value)=>{if(quota)throw Error('quota');store.set(id,value);}};
global.window={confirm:()=>confirm};
class E {
 constructor(){this.nodes={};this.attrs={};this.classes=new Set();this.children=[];this.events={};this.dataset={};this.classList={toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)};this.style={setProperty:(k,v)=>this.style[k]=v,removeProperty:k=>delete this.style[k]};this.textContent='';}
 attachShadow(){this.shadowRoot=new E();return this.shadowRoot;}
 querySelector(q){return this.nodes[q]??=new E();}
 querySelectorAll(q){const keys=q==='[data-show]'?['light','filter','aeration','brightness','color','details','temperature','water_quality','feeder']:['temperature','water_quality','feeder'];const type=q==='[data-show]'?'show':'entity';return keys.map(k=>{const e=this.querySelector('['+'data-'+type+'="'+k+'"]');e.dataset[type]=k;return e;});}
 addEventListener(k,f){this.events[k]=f;}
 setAttribute(k,v){this.attrs[k]=v;} getAttribute(k){return k==='src'?this.src:this.attrs[k]??null;}
 append(e){this.children.push(e);} replaceChildren(){this.children=[];} focus(){}
 showModal(){this.open=true;} close(){this.open=false;this.events.close?.();}
 dispatchEvent(e){this.event=e;}
}
global.document={createElement:()=>new E()};
global.HTMLElement=E;global.customElements={get(){},define(k,T){global.Panel=T;}};
global.CustomEvent=class {constructor(type,args){this.type=type;Object.assign(this,args)}};
require('../www/akvaryum-panel-v21.js');
const C=Panel.getStubConfig();C.storage_key='test';C.temperature='sensor.temp';C.water_quality='sensor.ph';C.feeder='button.feed';
const states={ [C.light]:{state:'on',attributes:{brightness:107,supported_color_modes:['color_temp','rgb'],rgb_color:[33,206,255]}},[C.filter]:{state:'on',attributes:{}},[C.aeration]:{state:'off',attributes:{}},'sensor.temp':{state:'25.4',attributes:{friendly_name:'Temperature',unit_of_measurement:'°C'}},'sensor.ph':{state:'7.2',attributes:{unit_of_measurement:'pH'}},'button.feed':{state:'unknown',attributes:{}},'switch.feed':{state:'off',attributes:{}},'binary_sensor.water':{state:'on',attributes:{}},'script.feed':{state:'off',attributes:{}}};
const server=require("./mock-server.cjs")();
const commands=[];const hass={user:server.user,callWS:server.callWS,states,callService:async(domain,action,data)=>commands.push({domain,action,data})};
async function make(){const card=new Panel();card.setConfig(C);card.hass=hass;await card.serverStore.pending;return card;}
(async()=>{
 const c=await make(); const btn=k=>c.$('[data-key="'+k+'"]');
 assert.equal(c.$('.photo').src,'/local/akvaryum-v2.jpg');
 assert.equal(c.$('.gear').onclick instanceof Function,true);
 assert.equal(btn('temperature').querySelector('small').textContent,'25.4 °C');assert.equal(btn('water_quality').querySelector('small').textContent,'7.2 pH');assert.equal(btn('feeder').disabled,false);
 assert.equal(c.$('.bubble-field').hidden,true);assert.equal(c.$('.water-motion').hidden,false);assert.equal(c.$('input[type=range]').value,'42');assert.equal(c.$('input[type=color]').value,'#21ceff');
 await c.toggle('filter');assert.deepEqual(commands.pop(),{domain:'switch',action:'turn_off',data:{entity_id:C.filter}});
 await c.toggle('aeration');assert.equal(commands.pop().data.entity_id,C.aeration);
 states[C.aeration].state='on';c.hass=hass;assert.equal(c.$('.bubble-field').hidden,false);
 await c.openSettings(); assert.equal(c.$('.settings').open,true);assert.equal(c.$('#bg-select').children.length,2);assert.equal(c.$('.remove').disabled,true);
 const tempSel=c.$('[data-entity="temperature"]');assert.ok(tempSel.children.some(x=>x.value==='sensor.temp'));assert.ok(!tempSel.children.some(x=>x.value==='switch.feed'||x.value==='binary_sensor.water'));
 const feedSel=c.$('[data-entity="feeder"]');assert.ok(feedSel.children.some(x=>x.value==='button.feed'));assert.ok(!feedSel.children.some(x=>x.value==='sensor.temp'));
 c.draft.show.aeration=false;c.draft.show.color=false;c.draft.show.temperature=false;c.draft.background='iwagumi';
 await c.saveSettings();assert.equal(c.$('.settings').open,false);assert.equal(btn('aeration').hidden,true);assert.equal(c.$('.bubble-field').hidden,false);assert.equal(c.$('.color').hidden,true);assert.equal(btn('temperature').hidden,true);assert.equal(c.$('.photo').src,'/local/akvaryum-iwagumi.jpg');
 store.clear();const reopened=await make();assert.equal(reopened.settings.background,'iwagumi');assert.equal(reopened.settings.show.aeration,false);assert.equal(reopened.settings.show.temperature,false);await reopened.openSettings();reopened.draft.background='default';reopened.$('.settings').close();assert.equal(reopened.settings.background,'iwagumi');
 await c.openSettings();const id='upload-test';c.draft.uploads.push({id,name:'test.jpg',src:'data:image/jpeg;base64,AAAA'});c.draft.background=id;c.refreshBackground();assert.equal(c.$('.remove').disabled,false);await c.saveSettings();assert.equal((await make()).settings.uploads.length,1);await c.openSettings();c.removeBackground();assert.equal(c.draft.background,'default');assert.equal(c.draft.uploads.length,0);await c.saveSettings();assert.equal((await make()).settings.uploads.length,0);
 await c.openSettings();await c.uploadBackground({type:'image/svg+xml',size:10});assert.equal(c.$('.settings-error').hidden,false);server.fail=true;c.draft.show.light=false;await c.saveSettings();assert.equal(c.$('.settings').open,true);assert.equal(c.settings.show.light,true);server.fail=false;c.$('.settings').close();
 confirm=false;await c.feed();assert.equal(commands.length,0);confirm=true;await c.feed();assert.deepEqual(commands.pop(),{domain:'button',action:'press',data:{entity_id:'button.feed'}});
 c.settings.entities.feeder='switch.feed';await c.feed();assert.equal(commands.pop().action,'turn_on');states['switch.feed'].state='on';confirm=false;await c.feed();assert.equal(commands.pop().action,'turn_off');states['switch.feed'].state='unavailable';await c.feed();assert.equal(commands.length,0);
 c.settings.entities.feeder='script.feed';confirm=true;await c.feed();assert.deepEqual(commands.pop(),{domain:'script',action:'turn_on',data:{entity_id:'script.feed'}});
 states[C.light].state='off';states[C.filter].state='off';c.hass=hass;assert.equal(c.$('.scene').style['--photo-light'],'0.24');assert.equal(c.$('.water-motion').hidden,true);
 states['sensor.temp'].state='unavailable';c.hass=hass;assert.equal(btn('temperature').disabled,true);assert.equal(btn('temperature').querySelector('small').textContent,'Erişilemiyor');
 console.log('V2.1 testleri başarılı: menü, seçimler, kalıcılık, iptal, kaldırma, hata, sensörler, güvenli yemleme ve V2 efektleri.');
})().catch(e=>{console.error(e);process.exitCode=1});
