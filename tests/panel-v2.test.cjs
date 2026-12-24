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
require('../www/akvaryum-panel-v2.js')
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
 assert.equal(card.$('.scene').style['--photo-light'],'0.24');
 assert.equal(card.$('.scene').style['--lamp-intensity'],'0');
 assert.equal(card.$('.bubble-field').hidden,true);
 assert.equal(card.$('input[type=range]').disabled,true);
 await card.toggle('aeration');await card.adjustLight({brightness_pct:80});assert.equal(commands.length,0);
 await card.toggle('light');assert.equal(commands[0].data.entity_id,c.light);
 // Verify every visual layer follows confirmed HA states independently.
 states[c.light].state='on';states[c.light].attributes.brightness=255;states[c.light].attributes.rgb_color=[255,0,0];
 states[c.filter].state='on';states[c.aeration].state='on';update();
 assert.equal(card.$('.bubble-field').hidden,false);
 assert.equal(card.$('.water-motion').hidden,false);
 assert.equal(card.$('.scene').style['--haze-opacity'],'0');
 assert.equal(card.$('.scene').style['--led-color'],'#ff0000');
 assert.equal(Number(card.$('.scene').style['--photo-light']),1.06);
 assert.ok(Number(card.$('.scene').style['--tint-strength'])>.7);
 states[c.aeration].state='off';update();assert.equal(card.$('.bubble-field').hidden,true);
 assert.equal(card.$('.water-motion').hidden,false);
 states[c.filter].state='off';update();assert.equal(card.$('.water-motion').hidden,true);
 assert.ok(Number(card.$('.scene').style['--haze-opacity'])>0);
 states[c.light].attributes.brightness=25;states[c.light].attributes.rgb_color=[20,80,255];update();
 assert.equal(card.$('.scene').style['--led-color'],'#1450ff');
 assert.ok(Number(card.$('.scene').style['--photo-light'])<.45);
 states[c.light].state='off';update();assert.equal(card.$('.scene').style['--photo-light'],'0.24');
 assert.equal(card.$('.scene').style['--tint-strength'],'0');
 states[c.light].state='unavailable';states[c.filter].state='unavailable';states[c.aeration].state='unavailable';update();
 assert.equal(card.$('.bubble-field').hidden,true);assert.equal(card.$('.water-motion').hidden,true);assert.equal(card.$('.scene').style['--haze-opacity'],'0');
 assert.equal(card.colorHex({hs_color:[120,100]}),'#00ff00');
 const white=card.colorHex({color_temp_kelvin:2700});assert.match(white,/^#[0-9a-f]{6}$/);
 assert.ok(parseInt(white.slice(1,3),16)>parseInt(white.slice(5,7),16));
 console.log('V2 testleri başarılı: komutlar, kabarcıklar, su akışı, renk ve parlaklık, kapalı/erişilemeyen durumlar.');
})().catch(e=>{console.error(e);process.exitCode=1});
