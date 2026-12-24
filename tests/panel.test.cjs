const assert = require('node:assert/strict');
class E {
  constructor(){this.nodes={};this.attrs={};this.classes=new Set();this.classList={toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)};this.style={setProperty:(k,v)=>this.style[k]=v,removeProperty:k=>delete this.style[k]};}
  attachShadow(){this.shadowRoot=new E();return this.shadowRoot}
  querySelector(q){return this.nodes[q]??=new E()}
  addEventListener(){}
  setAttribute(k,v){this.attrs[k]=v}
  dispatchEvent(e){this.event=e}
}
global.HTMLElement=E;global.customElements={get(){},define(k,T){global.card=new T()}};
require('../www/akvaryum-panel.js')
const c=card.constructor.getStubConfig();
assert.equal(c.light,'light.akvaryum_led');
assert.equal(c.filter,'switch.akvaryum_aritma');assert.equal(c.aeration,'switch.akvaryum_havalandirma');
assert.throws(()=>card.setConfig({light:'light.foo'}));
card.setConfig(c);
const commands=[];
const states={
  [c.light]:{state:'on',attributes:{brightness:107,supported_color_modes:['color_temp','rgb'],rgb_color:[33,206,255]}},
  [c.filter]:{state:'on',attributes:{}},
  [c.aeration]:{state:'off',attributes:{}}
}
function update(){card.hass={states,callService:async(d,a,data)=>{commands.push({d,a,data});}}}
(async()=>{
 update();
 assert.equal(card.$('[data-key="light"]').querySelector('small').textContent,'Açık');
 assert.equal(card.$('[data-key="aeration"]').querySelector('small').textContent,'Kapalı');
 assert.equal(card.$('.brightness').hidden,false);
 assert.equal(card.$('.color').hidden,false);
 assert.equal(card.$('input[type=range]').value,'42');
 assert.equal(card.$('input[type=color]').value,'#21ceff');
 await card.toggle('filter');assert.deepEqual(commands.pop(),{d:'switch',a:'turn_off',data:{entity_id:c.filter}});
 await card.toggle('aeration');assert.deepEqual(commands.pop(),{d:'switch',a:'turn_on',data:{entity_id:c.aeration}});
 await card.adjustLight({brightness_pct:75});assert.deepEqual(commands.pop(),{d:'light',a:'turn_on',data:{entity_id:c.light,brightness_pct:75}});
 await card.adjustLight({rgb_color:[255,0,0]});assert.deepEqual(commands.pop(),{d:'light',a:'turn_on',data:{entity_id:c.light,rgb_color:[255,0,0]}});
 states[c.aeration].state='unavailable';states[c.light].state='off';update();
 assert.equal(card.$('[data-key="aeration"]').disabled,true);
 assert.equal(card.$('.photo').classes.has('dim'),true);
 assert.equal(card.$('input[type=range]').disabled,true);
 await card.toggle('aeration');await card.adjustLight({brightness_pct:80});assert.equal(commands.length,0);
 await card.toggle('light');assert.equal(commands[0].data.entity_id,c.light);
 console.log('Akvaryum paneli: varlık durumları, ışık ayarları, anahtarlar ve erişilemeyen cihaz testleri başarılı.');
})().catch(e=>{console.error(e);process.exitCode=1});
