// Akvaryum Paneli V2.0.0 — Home Assistant Lovelace: custom:akvaryum-panel-v2
class AkvaryumPanelV2 extends HTMLElement {
  constructor() {
    super();
    const root=this.attachShadow({mode:'open'});
    // Stable, staggered trajectories keep the bubble stream natural and deterministic.
    const bubbles=Array.from({length:32},(_,i)=>{
      const x=93.5+1.45*Math.sin(i*2.31), size=.26+(i*17%44)/100;
      const rise=29+(i*13%7), duration=5.6+(i*19%39)/10;
      const drift=-1.6+(i*11%33)/10;
      return '<span class="bubble" style="--x:'+x.toFixed(2)+'%;--size:'+size+'cqw;--rise:-'+rise+'cqw;--drift:'+drift+'cqw;--rest:-'+(2+(i*7%31))+'cqw;--duration:'+duration+'s;--delay:-'+(i*0.391%duration).toFixed(2)+'s"></span>';
    }).join('');
    root.innerHTML=`
    <style>
      :host{display:block;width:100%;min-width:0;color:#eaf6f5;font:500 14px system-ui,sans-serif}
      ha-card{display:block;width:100%;max-width:1000px;margin:0 auto;overflow:hidden;background:#08131d;border:1px solid #253b46;border-radius:18px;color:#eaf6f5;container-type:inline-size}
      *{box-sizing:border-box}
      .scene{position:relative;width:100%;aspect-ratio:3/2;isolation:isolate;background:#09151f;overflow:hidden}
      .photo{display:block;width:100%;height:100%;object-fit:cover;filter:brightness(var(--photo-light,.24)) saturate(var(--photo-saturation,.68));transition:filter .5s ease}
      /* Water covers the inside glass only; the controls and stand remain unchanged. */
      .water{position:absolute;left:1.4%;right:1.4%;top:9.8%;bottom:28%;pointer-events:none;overflow:hidden}
      .water-tint,.water-light,.haze,.water-motion,.bubble-field{position:absolute;inset:0;pointer-events:none}
      .water-tint{background:var(--led-color,#c6edff);mix-blend-mode:color;opacity:var(--tint-strength,0);transition:opacity .45s,background-color .35s}
      .water-light{background:linear-gradient(180deg,var(--led-color,#c6edff) 0%,transparent 83%);mix-blend-mode:screen;opacity:var(--glow-strength,0);transition:opacity .45s,background .35s}
      .haze{background:linear-gradient(135deg,#b5ad875b,#bdc6a323 45%,#93a69a50);opacity:var(--haze-opacity,0);transition:opacity 1s ease}
      .water-motion{opacity:var(--motion-opacity,.52)}
      .water-motion svg{width:100%;height:100%;display:block}
      .surface-ripple{animation:surface-drift 7.5s ease-in-out infinite alternate;transform-origin:50% 0%}
      .surface-ripple.second{animation-duration:10s;animation-direction:alternate-reverse}
      .flow-path{stroke-dasharray:20 26;animation:flow-drift 7s linear infinite}
      @keyframes surface-drift{0%{transform:translate(-1.3%,.1%) scaleY(.92);opacity:.38}100%{transform:translate(1.5%,.7%) scaleY(1.09);opacity:.78}}
      @keyframes flow-drift{to{stroke-dashoffset:-184}}
      .bubble-field{overflow:hidden}
      .bubble{position:absolute;left:var(--x);bottom:18.2%;width:max(2px,var(--size));aspect-ratio:1;border-radius:50%;border:1px solid #e5fbffb5;background:radial-gradient(circle at 27% 22%,#fff9 0%,#bfefff20 30%,#9ad9ec0f 68%,#e6ffff60 100%);box-shadow:0 0 2px #c6edff61;animation:bubble-rise var(--duration) linear var(--delay) infinite;will-change:transform,opacity}
      @keyframes bubble-rise{0%{transform:translate(-50%,0) scale(.75);opacity:0}9%{opacity:.83}37%{transform:translate(calc(-50% + var(--drift)*.6),calc(var(--rise)*.37)) scale(.97)}71%{transform:translate(calc(-50% - var(--drift)*.42),calc(var(--rise)*.71)) scale(1.08);opacity:.64}94%{opacity:.4}100%{transform:translate(calc(-50% + var(--drift)),var(--rise)) scale(1.16);opacity:0}}
      .lamp-mask{position:absolute;top:5.75%;left:8.8%;width:82.4%;height:1.3%;background:#06101c;opacity:var(--lamp-mask,1);pointer-events:none;border-radius:2px;transition:opacity .45s}
      .lamp{position:absolute;top:5.95%;left:8.9%;width:82.2%;height:.62%;background:var(--led-color,#c6edff);border-radius:3px;opacity:var(--lamp-intensity,0);box-shadow:0 0 .7cqw .18cqw var(--led-color,#c6edff),0 .65cqw 2.6cqw .34cqw var(--led-color,#c6edff);pointer-events:none;transition:opacity .45s,background-color .35s,box-shadow .35s}
      [hidden]{display:none!important}
      .title{position:absolute;top:12%;left:5%;display:flex;align-items:center;gap:.6em;text-shadow:0 2px 5px #000;color:white;font-weight:650;font-size:clamp(14px,3.5cqw,24px);letter-spacing:.03em}
      .widgets{position:absolute;bottom:3.2%;left:3%;right:3%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2cqw}
      button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
      .device{min-width:0;display:flex;flex-direction:row;align-items:center;text-align:left;gap:clamp(4px,1.6cqw,12px);padding:clamp(6px,1.9cqw,15px);border-radius:clamp(8px,2cqw,15px);background:rgba(8,22,33,.94);border:1px solid #34444e;min-height:clamp(44px,15cqw,86px);transition:background .2s,border-color .2s}
      .device:hover{background:#152e3a}
      .device.active{background:linear-gradient(140deg,#10404a,#102c37);border-color:#349b94}
      .device:disabled{cursor:default;opacity:.65}
      .device svg{width:clamp(17px,5cqw,32px);height:clamp(17px,5cqw,32px);flex-shrink:0;color:#81959c}
      .device.active svg{color:#7affd9;filter:drop-shadow(0 0 5px #51eac75c)}
      .device[data-key="light"].active svg{color:var(--led-color,#a6fff1)}
      .device .desc{display:flex;min-width:0;flex-direction:column;gap:2px}
      .device strong{font-weight:650;font-size:clamp(10px,2.55cqw,17px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .device small{font-size:clamp(10px,2.2cqw,13px);color:#a8bac3;white-space:nowrap}
      .device.active small{color:#94f5d5}
      .adjust{padding:12px clamp(12px,4cqw,24px) 16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;background:#0d1b26}
      .adjust[hidden], .brightness[hidden], .color[hidden], .message[hidden]{display:none}
      .brightness{display:flex;flex:1 1 150px;flex-direction:column;gap:8px;min-width:0}
      .row{display:flex;align-items:center;justify-content:space-between;gap:10px}
      .label{font-size:12px;color:#b5cbd2}
      .level{font-variant-numeric:tabular-nums;color:#e6ffff}
      input[type=range]{width:100%;min-width:0;accent-color:#5fdfd5;cursor:pointer;margin:0}
      input[type=color]{width:38px;height:32px;padding:2px;border:1px solid #49616c;border-radius:7px;background:#263e4d;cursor:pointer}
      .color{display:flex;gap:7px;flex-direction:column;align-items:center}
      .more{padding:9px 12px;border:1px solid #3a5664;background:#142c39;border-radius:10px;white-space:nowrap;font-size:12px}
      .message{margin:0;padding:10px 15px;color:#ffd6ad;background:#402c22;font-size:12px}
      button:focus-visible,input:focus-visible{outline:2px solid #7affd9;outline-offset:2px}
      @container (max-width:590px){.device{flex-direction:column;text-align:center;justify-content:center;gap:1px;min-height:0;padding:4px 2px}.device .desc{gap:0}.device svg{width:clamp(16px,4.5cqw,24px);height:clamp(16px,4.5cqw,24px)}}
      @media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}.bubble{opacity:.58;transform:translate(calc(-50% + var(--drift)),var(--rest))}}
    </style>
    <ha-card>
      <div class="scene">
        <img class="photo" alt="Bitkili akvaryum">
        <div class="water" aria-hidden="true">
          <div class="water-tint"></div><div class="water-light"></div>
          <div class="haze"></div>
          <div class="water-motion" hidden>
            <svg viewBox="0 0 1000 620" preserveAspectRatio="none" fill="none">
              <g stroke="#c9fbff" stroke-linecap="round" stroke-width="2">
                <path class="surface-ripple" stroke-opacity=".26" d="M-40 19Q25 8 90 20T220 20T350 20T480 20T610 20T740 20T870 20T1000 20T1130 20"/>
                <path class="surface-ripple second" stroke-opacity=".18" d="M-40 32Q20 42 80 31T200 31T320 31T440 31T560 31T680 31T800 31T920 31T1040 31"/>
                <path class="flow-path" stroke-opacity=".25" d="M128 105C176 84 216 94 278 111S399 118 471 91"/>
                <path class="flow-path" stroke-opacity=".14" d="M132 120C200 111 242 131 318 143S428 139 504 119" style="animation-duration:9s"/>
              </g>
            </svg>
          </div>
          <div class="bubble-field" hidden>${bubbles}</div>
        </div>
        <div class="lamp-mask" aria-hidden="true"></div><div class="lamp" aria-hidden="true"></div>
        <div class="title">Akvaryum</div>
        <div class="widgets">
          <button class="device" data-key="light" type="button" aria-pressed="false" disabled>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 15c-2-2-3-4-2-7a6 6 0 0 1 12 1c0 2-1 4-2 6l-1 2H9zM9 20h6M10 22h4"/></svg>
            <span class="desc"><strong>LED</strong><small>Bekleniyor</small></span>
          </button>
          <button class="device" data-key="filter" type="button" aria-pressed="false" disabled>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h4M9 3V1m6 2V1"/></svg>
            <span class="desc"><strong>Arıtma</strong><small>Bekleniyor</small></span>
          </button>
          <button class="device" data-key="aeration" type="button" aria-pressed="false" disabled>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8" cy="16" r="4.5"/><circle cx="16.5" cy="6.5" r="3.5"/><circle cx="17.5" cy="17.5" r="2.5"/><circle cx="6" cy="5" r="1.5"/></svg>
            <span class="desc"><strong>Havalandırma</strong><small>Bekleniyor</small></span>
          </button>
        </div>
      </div>
      <div class="adjust" hidden>
        <label class="brightness" hidden>
          <span class="row"><span class="label">LED parlaklığı</span><span class="level">—</span></span>
          <input type="range" min="1" max="100" step="1" value="60" disabled>
        </label>
        <label class="color" hidden><span class="label">Renk</span><input type="color" value="#a6fff1" disabled></label>
        <button class="more" type="button">LED ayrıntıları</button>
      </div>
      <p class="message" role="status" hidden></p>
    </ha-card>`;
    this.$=selector=>root.querySelector(selector);
    for(const k of ['light','filter','aeration']){
      const el=this.$('[data-key="'+k+'"]');
      el.addEventListener('click',()=>this.toggle(k));
      el.addEventListener('contextmenu',e=>{e.preventDefault();this.moreInfo(k)});
    }
    this.$('.more').onclick=()=>this.moreInfo('light');
    this.$('input[type=range]').oninput=e=>{this.$('.level').textContent='%'+e.target.value;this.applyLighting(this.entity('light'),{pct:Number(e.target.value)})};
    this.$('input[type=range]').onchange=e=>this.adjustLight({brightness_pct:Number(e.target.value)});
    this.$('input[type=color]').oninput=e=>this.applyLighting(this.entity('light'),{hex:e.target.value});
    this.$('input[type=range]').onblur=()=>this.render();
    this.$('input[type=color]').onblur=()=>this.render();
    this.$('input[type=color]').onchange=e=>{
      const hex=e.target.value;
      if(/^#[\da-f]{6}$/i.test(hex)) this.adjustLight({rgb_color:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))});
    };
  }
  static getStubConfig(){return {light:'light.akvaryum_led',filter:'switch.akvaryum_aritma',aeration:'switch.akvaryum_havalandirma'};}
  setConfig(config){
    if(!config||!['light','filter','aeration'].every(k=>typeof config[k]==='string' && /^(light|switch)\.[a-z0-9_]+$/.test(config[k]))) throw Error('light, filter ve aeration alanlarına gerçek light/switch varlık kimliklerini girin.');
    this.cfg={image:'/local/akvaryum-v2.jpg',name:'Akvaryum',...config};
    this.$('.title').textContent=this.cfg.name;
    const p=this.$('.photo');
    p.onerror=()=>this.showError('Akvaryum görseli yüklenemedi. www/akvaryum-v2.jpg dosyasını kontrol edin.');
    p.src=this.cfg.image;
    this.render();
  }
  set hass(h){this.ha=h;this.render();}
  getCardSize(){return 7;}
  getGridOptions(){return {columns:12,rows:7,min_columns:6,min_rows:4};}
  entity(key){return this.ha?.states?.[this.cfg?.[key]];}
  available(s){return s?.state==='on'||s?.state==='off';}
  showError(msg){this.$('.message').textContent=msg;this.$('.message').hidden=!msg;}
  async service(k,action,extra={}){
    const id=this.cfg?.[k];
    if(!id||!this.available(this.entity(k))||!this.ha?.callService)return;
    try { this.showError(''); await this.ha.callService(id.split('.')[0],action,{entity_id:id,...extra}); }
    catch(e){this.showError('Komut gönderilemedi. Cihazın bağlantısını kontrol edin.');this.render();}
  }
  toggle(k){
    const s=this.entity(k);
    if(this.available(s)) return this.service(k,s.state==='on'?'turn_off':'turn_on');
  }
  adjustLight(extra){
    if(this.cfg?.light?.startsWith('light.')&&this.entity('light')?.state==='on') return this.service('light','turn_on',extra);
  }
  moreInfo(k){const id=this.cfg?.[k];if(id)this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId:id}}));}
  clamp(v,min=0,max=255){return Math.max(min,Math.min(max,v));}
  colorHex(attrs){
    let rgb=attrs.rgb_color;
    if(!Array.isArray(rgb)||rgb.length<3||!rgb.slice(0,3).every(Number.isFinite)){
      if(Array.isArray(attrs.hs_color)&&attrs.hs_color.length>=2&&attrs.hs_color.slice(0,2).every(Number.isFinite)){
        const [h,s]=attrs.hs_color, sat=this.clamp(s,0,100)/100;
        const f=n=>{const k=(n+((h%360)+360)%360/60)%6;return 255*(1-sat*Math.max(0,Math.min(k,4-k,1)));};
        rgb=[f(5),f(3),f(1)];
      }else if(Number.isFinite(attrs.color_temp_kelvin)){
        const t=this.clamp(attrs.color_temp_kelvin,1000,40000)/100;
        rgb=[t<=66?255:329.6987*Math.pow(t-60,-.1332048),t<=66?99.4708*Math.log(t)-161.1196:288.1222*Math.pow(t-60,-.0755148),t>=66?255:t<=19?0:138.5177*Math.log(t-10)-305.0448];
      }else return '#c6edff';
    }
    return '#'+rgb.slice(0,3).map(v=>Math.round(this.clamp(v)).toString(16).padStart(2,'0')).join('');
  }
  brightnessPct(led){const b=led?.attributes?.brightness;return Number.isFinite(b)?Math.round(this.clamp(b)/255*100):null;}
  applyLighting(led,preview={}){
    const active=led?.state==='on',attrs=led?.attributes||{},scene=this.$('.scene');
    const hex=/^#[\da-f]{6}$/i.test(preview.hex||'')?preview.hex:this.colorHex(attrs);
    const pct=Number.isFinite(preview.pct)?this.clamp(preview.pct,0,100):this.brightnessPct(led);
    const level=active?(pct??100)/100:0;
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const saturation=(Math.max(...rgb)-Math.min(...rgb))/255;
    const set=(n,v)=>scene.style.setProperty(n,String(v));
    set('--led-color',hex);
    set('--photo-light',active ? .36+.70*level : .24);
    set('--photo-saturation',active ? .86+.17*level : .62);
    set('--tint-strength',active?(.20+.58*saturation)*(.30+.70*level):0);
    set('--glow-strength',active ? .06+.22*level : 0);
    set('--lamp-mask',active?Math.max(.05,.85-.80*level):1);
    set('--lamp-intensity',active ? .22+.78*level : 0);
    set('--motion-opacity',active ? .34+.34*level : .26);
  }
  render(){
    if(!this.cfg||!this.ha?.states)return;
    for(const k of ['light','filter','aeration']){
      const s=this.entity(k),btn=this.$('[data-key="'+k+'"]'),active=s?.state==='on';
      btn.disabled=!this.available(s);
      btn.classList.toggle('active',active);
      btn.setAttribute('aria-pressed',String(active));
      btn.querySelector('small').textContent=active?'Açık':s?.state==='off'?'Kapalı':s?'Erişilemiyor':'Bulunamadı';
      btn.title=(k==='light'?'Aydınlatma':k==='filter'?'Arıtma':'Havalandırma')+' — '+btn.querySelector('small').textContent;
      btn.setAttribute('aria-label',btn.title);
    }
    const led=this.entity('light'),active=led?.state==='on',attrs=led?.attributes||{},lightDomain=this.cfg.light.startsWith('light.'),modes=attrs.supported_color_modes||[];
    const brightness=lightDomain&&(typeof attrs.brightness==='number'||modes.some(m=>!['onoff','unknown'].includes(m)));
    const color=lightDomain&&modes.some(m=>['hs','xy','rgb','rgbw','rgbww'].includes(m));
    const hex=this.colorHex(attrs),pct=this.brightnessPct(led);
    this.applyLighting(led);
    const filter=this.entity('filter'),air=this.entity('aeration');
    this.$('.bubble-field').hidden=air?.state!=='on';
    this.$('.water-motion').hidden=filter?.state!=='on';
    this.$('.scene').style.setProperty('--haze-opacity',filter?.state==='off'?'0.46':'0');
    this.$('.adjust').hidden=!lightDomain||!led;
    this.$('.brightness').hidden=!brightness;
    this.$('.color').hidden=!color;
    const range=this.$('input[type=range]'),picker=this.$('input[type=color]');
    range.disabled=!active||!brightness;
    picker.disabled=!active||!color;
    if(this.shadowRoot.activeElement!==range){
      range.value=String(Math.max(1,pct??60));
      this.$('.level').textContent=pct===null?'—':'%'+pct;
    }
    if(this.shadowRoot.activeElement!==picker)picker.value=hex;
  }
}
if(!customElements.get('akvaryum-panel-v2'))customElements.define('akvaryum-panel-v2',AkvaryumPanelV2);
if(typeof window!=='undefined'){
  window.customCards=window.customCards||[];
  if(!window.customCards.some(c=>c.type==='akvaryum-panel-v2'))window.customCards.push({type:'akvaryum-panel-v2',name:'Akvaryum Paneli V2',description:'Canlı kabarcıklar, su akışı ve RGB ışık görselleştirmesi',preview:true});
}
