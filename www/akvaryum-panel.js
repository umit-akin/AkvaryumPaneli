// Home Assistant Lovelace: custom:akvaryum-panel
class AkvaryumPanel extends HTMLElement {
  constructor() {
    super();
    const root=this.attachShadow({mode:'open'});
    root.innerHTML=`
    <style>
      :host{display:block;width:100%;min-width:0;color:#eaf6f5;font:500 14px system-ui,sans-serif}
      ha-card{display:block;width:100%;max-width:1000px;margin:0 auto;overflow:hidden;background:#08131d;border:1px solid #253b46;border-radius:18px;color:#eaf6f5;container-type:inline-size}
      *{box-sizing:border-box}
      .scene{position:relative;width:100%;aspect-ratio:3/2;isolation:isolate;background:#09151f;overflow:hidden}
      .photo{display:block;width:100%;height:100%;object-fit:cover;transition:filter .6s}
      .photo.dim{filter:brightness(.32) saturate(.65)}
      .aurora{position:absolute;inset:0 2% 28%;pointer-events:none;background:linear-gradient(var(--led-color,#b7edff),transparent 60%);mix-blend-mode:screen;opacity:var(--led-opacity,0);transition:opacity .5s,background .5s}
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
      @media(prefers-reduced-motion:reduce){*{transition:none!important}}
    </style>
    <ha-card>
      <div class="scene">
        <img class="photo dim" alt="Bitkili akvaryum">
        <div class="aurora"></div>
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
    this.$('input[type=range]').oninput=e=>{this.$('.level').textContent='%'+e.target.value};
    this.$('input[type=range]').onchange=e=>this.adjustLight({brightness_pct:Number(e.target.value)});
    this.$('input[type=color]').onchange=e=>{
      const hex=e.target.value;
      if(/^#[\da-f]{6}$/i.test(hex)) this.adjustLight({rgb_color:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))});
    };
  }
  static getStubConfig(){return {light:'light.akvaryum_led',filter:'switch.akvaryum_aritma',aeration:'switch.akvaryum_havalandirma'};}
  setConfig(config){
    if(!config||!['light','filter','aeration'].every(k=>typeof config[k]==='string' && /^(light|switch)\.[a-z0-9_]+$/.test(config[k]))) throw Error('light, filter ve aeration alanlarına gerçek light/switch varlık kimliklerini girin.');
    this.cfg={image:'/local/akvaryum.jpg',name:'Akvaryum',...config};
    this.$('.title').textContent=this.cfg.name;
    const p=this.$('.photo');
    p.onerror=()=>this.showError('Akvaryum görseli yüklenemedi. www/akvaryum.jpg dosyasını kontrol edin.');
    p.src=this.cfg.image;
    this.render();
  }
  set hass(h){this.ha=h;this.render();}
  getCardSize(){return 6;}
  getGridOptions(){return {columns:12,rows:6,min_columns:6,min_rows:4};}
  entity(key){return this.ha?.states?.[this.cfg?.[key]];}
  available(s){return s?.state==='on'||s?.state==='off';}
  showError(msg){this.$('.message').textContent=msg;this.$('.message').hidden=!msg;}
  async service(k,action,extra={}){
    const id=this.cfg?.[k];
    if(!id||!this.available(this.entity(k))||!this.ha?.callService)return;
    try { this.showError(''); await this.ha.callService(id.split('.')[0],action,{entity_id:id,...extra}); }
    catch(e){this.showError('Komut gönderilemedi. Cihazın bağlantısını kontrol edin.');}
  }
  toggle(k){
    const s=this.entity(k);
    if(this.available(s)) return this.service(k,s.state==='on'?'turn_off':'turn_on');
  }
  adjustLight(extra){
    if(this.cfg?.light?.startsWith('light.')&&this.entity('light')?.state==='on') return this.service('light','turn_on',extra);
  }
  moreInfo(k){const id=this.cfg?.[k];if(id)this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId:id}}));}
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
    const rgb=attrs.rgb_color;
    const hex=Array.isArray(rgb)&&rgb.length===3&&rgb.every(v=>Number.isFinite(v))?'#'+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join(''):'#a6fff1';
    const pct=typeof attrs.brightness==='number'?Math.round(attrs.brightness/255*100):null;
    const photo=this.$('.photo'),scene=this.$('.scene');
    photo.classList.toggle('dim',!active);
    // Illustration only; light color and brightness are read from HA.
    scene.style.setProperty('--led-color',hex);
    scene.style.setProperty('--led-opacity',active?String(.16*(pct==null?1:Math.max(.15,pct/100))):'0');
    if(active)photo.style.filter='brightness('+String(pct==null?1:.48+.52*pct/100)+')';
    else photo.style.removeProperty('filter');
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
if(!customElements.get('akvaryum-panel'))customElements.define('akvaryum-panel',AkvaryumPanel);
if(typeof window!=='undefined'){
  window.customCards=window.customCards||[];
  if(!window.customCards.some(c=>c.type==='akvaryum-panel'))window.customCards.push({type:'akvaryum-panel',name:'Akvaryum Paneli',description:'LED, arıtma ve havalandırma kontrolü',preview:true});
}
