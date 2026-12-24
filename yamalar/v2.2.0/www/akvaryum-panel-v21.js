/* Common embedded server-backed store: no separate resource required. */
class UmitPanelStore {
  constructor(key, legacy, onApply, onStatus=()=>{}) {
    this.key=key; this.legacy=legacy; this.onApply=onApply; this.onStatus=onStatus;
    this.revision=null; this.ready=false; this.pending=null; this.writing=false;
    this.nextCheck=0; this.error='';
  }
  bind(hass) {
    this.hass=hass;
    if(hass?.callWS && !this.pending && !this.writing && Date.now()>=this.nextCheck) this.refresh();
  }
  static legacy(key) {
    try { const value=JSON.parse(localStorage.getItem(key)||'null'); return value && typeof value==='object' && !Array.isArray(value)?value:null; } catch {return null;}
  }
  static removeLegacy(key) {try{localStorage.removeItem(key)}catch{}}
  message() {
    return this.error || (!this.ready?'Home Assistant ayar deposu yükleniyor…':this.hass?.user?.is_admin===false?'Ayarları yalnızca yönetici kaydedebilir.':'');
  }
  refresh(force=false) {
    if(this.pending)return this.pending;
    if(this.writing)return Promise.resolve(this.ready);
    if(!this.hass?.callWS){this.error='Home Assistant bağlantısı yok.';this.onStatus();return Promise.resolve(false)}
    if(!force&&Date.now()<this.nextCheck)return Promise.resolve(this.ready);
    this.pending=(async()=>{
      await Promise.resolve();
      try{
        const message={type:'umit_panel_ayarlar/get',key:this.key};
        if(this.revision!==null)message.known_revision=this.revision;
        let row=await this.hass.callWS(message);
        if(!Number.isInteger(row?.revision)||row.revision<0)throw Error('Geçersiz sunucu yanıtı');
        // Migrate only after a successful read of an entirely new profile.
        if(row.revision===0 && this.revision===null && this.legacy && this.hass?.user?.is_admin===true){
          try{
            const migrated=await this.hass.callWS({type:'umit_panel_ayarlar/set',key:this.key,expected_revision:0,settings:this.legacy});
            row={...migrated,settings:this.legacy};
            UmitPanelStore.removeLegacy(this.key);
          }catch(e){
            if(e?.code!=='conflict')throw e;
            row=await this.hass.callWS({type:'umit_panel_ayarlar/get',key:this.key});
          }
        }
        const changed=this.revision!==row.revision;
        this.revision=row.revision;this.ready=true;this.error='';this.legacy=null;
        if(changed&&!row.unchanged)this.onApply(row.found?row.settings:null);
        return true;
      }catch(e){
        this.error='Sunucu ayar deposuna erişilemedi. Ümit Panel Ayarları eklentisini ve bağlantıyı kontrol edin.';
        if(e?.code==='too_large')this.error='Eski ayarlar 3 MB sınırını aşıyor. Daha küçük görsellerle yeniden kaydedin.';
        return false;
      }finally{this.pending=null;this.nextCheck=Date.now()+(this.error?15000:60000);this.onStatus();}
    })();
    return this.pending;
  }
  async write(settings, expectedRevision) {
    if(!this.ready||this.error||!this.hass?.callWS)throw Error(this.message()||'Ayar deposu hazır değil.');
    if(this.hass?.user?.is_admin===false)throw Error('Yönetici hesabıyla giriş yapın.');
    if(this.writing)throw Error('Kayıt işlemi sürüyor.');
    if(expectedRevision!==this.revision)throw Error('Ayarlar başka bir oturumda değişti. Menüyü kapatıp yeniden açın.');
    this.writing=true;
    try{
      const msg={type:'umit_panel_ayarlar/'+(settings===null?'reset':'set'),key:this.key,expected_revision:expectedRevision};
      if(settings!==null)msg.settings=settings;
      const row=await this.hass.callWS(msg);
      if(!Number.isInteger(row?.revision))throw Error('Geçersiz sunucu yanıtı');
      this.revision=row.revision;this.legacy=null;this.error='';UmitPanelStore.removeLegacy(this.key);
      this.onApply(settings);return true;
    }catch(e){
      if(e?.code==='conflict'){this.nextCheck=0;throw Error('Ayarlar başka bir oturumda değişti. Menüyü kapatıp yeniden açın.');}
      throw Error(e?.message||'Sunucuya kayıt yapılamadı.');
    }finally{this.writing=false;this.onStatus();}
  }
}

// Akvaryum Paneli V2.2.0 — Home Assistant Lovelace: custom:akvaryum-panel-v21
class AkvaryumPanelV21 extends HTMLElement {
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
      .widgets{position:absolute;bottom:3.2%;left:3%;right:max(52px,10%);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2cqw}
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
      .gear{position:absolute;right:2.4%;bottom:3.2%;width:clamp(36px,8.5%,48px);aspect-ratio:1;display:grid;place-items:center;background:#0f2634f2;border:1px solid #52717d;border-radius:12px;color:#bce7e6;box-shadow:0 4px 14px #0006;z-index:3;padding:5px}
      .gear:hover{background:#1c4452;color:#fff}.gear svg{width:72%;height:72%}
      .extras{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,135px),1fr));gap:8px;padding:10px 12px;background:#0d1b26;border-top:1px solid #213541}
      .extras .device{min-height:58px;padding:9px 12px;flex-direction:row;text-align:left;justify-content:flex-start;gap:9px}.extras .device small{white-space:normal;overflow-wrap:anywhere}.extras .device strong{white-space:normal}.extras .device svg{width:24px;height:24px}
      .settings{color:#eaf6f5;background:#0b1924;border:1px solid #3f6571;border-radius:18px;width:min(540px,calc(100vw - 24px));max-height:min(92dvh,820px);padding:0;box-shadow:0 20px 72px #000a;font:500 14px system-ui,sans-serif;overflow:auto}
      .settings::backdrop{background:rgba(2,10,18,.78);backdrop-filter:blur(4px)}
      .settings-head{position:sticky;top:0;z-index:1;background:#102431;padding:17px 18px;border-bottom:1px solid #304752;display:flex;justify-content:space-between;align-items:center;gap:10px}.settings-head h2{font-size:19px;margin:0}.settings-head p{margin:4px 0 0;font-size:12px;color:#a2bac6}.close-settings{background:transparent;border:1px solid #425e6b;border-radius:10px;width:36px;height:36px;font-size:22px;flex-shrink:0}
      .settings-body{padding:15px 18px;display:grid;gap:18px}.settings section{display:grid;gap:10px}.settings h3{font-size:14px;margin:0;color:#a8f4e0}.settings label{color:#d4e6e9}.settings select{font:inherit;width:100%;min-width:0;color:#e6faf9;background:#122e3e;border:1px solid #466170;border-radius:9px;padding:10px;color-scheme:dark}.settings select:focus-visible{outline:2px solid #7affd9}
      .background-preview{aspect-ratio:3/2;width:100%;max-height:145px;object-fit:cover;border-radius:10px;border:1px solid #2c4350;background:#08151e}.bg-actions{display:flex;flex-wrap:wrap;gap:8px}.settings button.action{background:#183846;border:1px solid #3e6572;border-radius:9px;padding:9px 12px;font-size:13px;min-height:40px}.settings button.action:hover{background:#255262}.settings button.action:disabled{opacity:.45;cursor:not-allowed}.settings button.remove{color:#ffbba9}.settings .help{margin:0;font-size:11.5px;line-height:1.45;color:#a6bac4}.settings .check-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.check{display:flex;align-items:center;gap:9px;padding:9px;background:#112a37;border:1px solid #25424f;border-radius:9px;font-size:13px}.check input{margin:0;accent-color:#58dfce;width:17px;height:17px;flex-shrink:0}.entity-field{display:grid;gap:6px}.settings-footer{position:sticky;bottom:0;background:#102431;border-top:1px solid #304752;padding:12px 18px;display:flex;justify-content:flex-end;gap:8px}.settings button.save{background:#70e0cd;color:#092725;border:0;font-weight:700}.settings-error{color:#ffbaac;font-size:12px;margin:0;overflow-wrap:anywhere}.settings button:focus-visible,.settings input:focus-visible{outline:2px solid #7affd9;outline-offset:2px}
      @media(max-width:360px){.settings .check-grid{grid-template-columns:1fr}.settings-body,.settings-head,.settings-footer{padding-left:12px;padding-right:12px}}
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
        <button class="gear" type="button" title="Geliştirici menüsü" aria-label="Geliştirici menüsü" aria-haspopup="dialog" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/><path d="m9.3 3-.5 2.4-2 .9-2.1-1.2-2.1 3.6 2 1.6-.1 2.3-1.9 1.6 2.1 3.6 2.2-1.1 1.9 1 .5 2.3h4.2l.5-2.3 2-1 2.1 1.1 2.1-3.6-2-1.6v-2.3l2-1.6-2.1-3.6-2.2 1.2-1.9-.9L13.4 3Z"/></svg></button>
      </div>
      <div class="extras" hidden>
        <button class="device" data-key="temperature" type="button" hidden disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 14.5V5a3 3 0 0 1 6 0v9.5a5 5 0 1 1-6 0ZM12 9v8"/><circle cx="12" cy="18" r="1.5"/></svg><span class="desc"><strong>Su sıcaklığı</strong><small>—</small></span></button>
        <button class="device" data-key="water_quality" type="button" hidden disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13Z"/><path d="m9 15 2 2 4-5"/></svg><span class="desc"><strong>Su kalitesi</strong><small>—</small></span></button>
        <button class="device" data-key="feeder" type="button" hidden disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="2" width="14" height="8" rx="2"/><path d="M10 10v4h4v-4M8 17h.01M12 19h.01M16 17h.01M12 22h.01" stroke-linecap="round" stroke-width="2.5"/></svg><span class="desc"><strong>Yemleme</strong><small>—</small></span></button>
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
      <dialog class="settings" aria-labelledby="settings-title">
        <div class="settings-head"><div><h2 id="settings-title">Geliştirici menüsü</h2><p>Akvaryum görünümü ve araçları</p></div><button class="close-settings" type="button" aria-label="Kapat">×</button></div>
        <div class="settings-body">
          <section><h3>Arka plan</h3><label for="bg-select">Akvaryum görseli</label><select id="bg-select"></select><img class="background-preview" alt="Seçilen akvaryum arka planı"><div class="bg-actions"><button class="action upload" type="button">＋ Yeni görsel yükle</button><button class="action remove" type="button">Kaldır</button><input type="file" class="image-file" accept="image/jpeg,image/png,image/webp" hidden></div><p class="help">JPG, PNG veya WebP · 12 MB’a kadar · 3:2 oranına kırpılır. Yalnızca yüklediğin görseller kaldırılabilir.</p></section>
          <section><h3>Panelde gösterilecek araçlar</h3><div class="check-grid">
            <label class="check"><input type="checkbox" data-show="light">LED</label><label class="check"><input type="checkbox" data-show="filter">Arıtma</label><label class="check"><input type="checkbox" data-show="aeration">Havalandırma</label><label class="check"><input type="checkbox" data-show="brightness">LED parlaklığı</label><label class="check"><input type="checkbox" data-show="color">LED rengi</label><label class="check"><input type="checkbox" data-show="details">LED ayrıntıları</label><label class="check"><input type="checkbox" data-show="temperature">Su sıcaklığı</label><label class="check"><input type="checkbox" data-show="water_quality">Su kalitesi</label><label class="check"><input type="checkbox" data-show="feeder">Yemleme makinesi</label>
          </div><p class="help">Gizlemek cihazı kapatmaz. Efektler cihazların gerçek durumlarını izlemeye devam eder.</p></section>
          <section><h3>Ek araçların varlıkları</h3><label class="entity-field">Su sıcaklığı sensörü<select data-entity="temperature"></select></label><label class="entity-field">Su kalitesi sensörü<select data-entity="water_quality"></select></label><label class="entity-field">Yemleme makinesi<select data-entity="feeder"></select></label><p class="help">Home Assistant varlıklarından seç. Sensörler kendi değerlerini gösterir; yemleme yalnızca onayla çalışır.</p></section>
          <p class="help">Seçimler ve yüklenen arka planlar Home Assistant sunucusunda saklanır. Aynı panel kimliğiyle tüm cihazlarda kullanılır.</p><p class="settings-error" role="alert" hidden></p>
        </div>
        <div class="settings-footer"><button class="action cancel" type="button">Vazgeç</button><button class="action save" type="button">Kaydet</button></div>
      </dialog>
    </ha-card>`;
    this.$=selector=>root.querySelector(selector);
    for(const k of ['light','filter','aeration']){
      const el=this.$('[data-key="'+k+'"]');
      el.addEventListener('click',()=>this.toggle(k));
      el.addEventListener('contextmenu',e=>{e.preventDefault();this.moreInfo(k)});
    }
    this.$('.gear').onclick=()=>this.openSettings();
    const modal=this.$('.settings');
    this.$('.close-settings').onclick=this.$('.cancel').onclick=()=>modal.close();
    modal.addEventListener('close',()=>{this.draft=null;this.$('.gear').setAttribute('aria-expanded','false');this.$('.gear').focus();});
    this.$('.save').onclick=()=>this.saveSettings();
    this.$('#bg-select').onchange=e=>{if(this.draft){this.draft.background=e.target.value;this.refreshBackground();}};
    this.$('.upload').onclick=()=>this.$('.image-file').click();
    this.$('.image-file').onchange=e=>{const file=e.target.files?.[0];e.target.value='';if(file)this.uploadBackground(file);};
    this.$('.remove').onclick=()=>this.removeBackground();
    for(const el of root.querySelectorAll('[data-show]'))el.onchange=()=>{if(this.draft)this.draft.show[el.dataset.show]=el.checked;};
    for(const el of root.querySelectorAll('[data-entity]'))el.onchange=()=>{if(this.draft)this.draft.entities[el.dataset.entity]=el.value;};
    for(const k of ['temperature','water_quality']) this.$('[data-key="'+k+'"]').onclick=()=>this.moreInfo(k);
    this.$('[data-key="feeder"]').onclick=()=>this.feed();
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
    p.onerror=()=>this.showError('Akvaryum görseli yüklenemedi. Seçilen görselin www dosyasını kontrol edin.');
    p.onload=()=>{if(this.$('.message').textContent.startsWith('Akvaryum görseli yüklenemedi.'))this.showError('');};
    this.profileKey='akvaryum-panel-v21:'+String(this.cfg.storage_key||[this.cfg.name,this.cfg.light,this.cfg.filter,this.cfg.aeration].join('|'));
    this.builtins=[{id:'default',name:'Tropikal bitkili',src:this.cfg.image}, {id:'iwagumi',name:'Kayalık tropikal (Iwagumi)',src:this.cfg.alternate_image||'/local/akvaryum-iwagumi.jpg'}];
    for(const [i,b] of (Array.isArray(config.backgrounds)?config.backgrounds:[]).entries())if(b&&typeof b.image==='string'&&typeof b.name==='string')this.builtins.push({id:'yaml-'+i,name:b.name,src:b.image});
    const legacy=UmitPanelStore.legacy(this.profileKey);
    this.settings=this.loadSettings(legacy);
    const store=new UmitPanelStore(this.profileKey,legacy?this.settings:null,saved=>{
      if(this.serverStore!==store)return;this.settings=this.loadSettings(saved);this.applySettings();this.render();
    });
    this.serverStore=store;store.bind(this.ha);
    this.applySettings();
    this.render();
  }
  set hass(h){this.ha=h;this.serverStore?.bind(h);this.render();}
  getCardSize(){return 7;}
  getGridOptions(){return {columns:12,rows:7,min_columns:6,min_rows:4};}
  entityId(key){return ['temperature','water_quality','feeder'].includes(key)?this.settings?.entities?.[key]:this.cfg?.[key];}
  entity(key){return this.ha?.states?.[this.entityId(key)];}
  validEntity(k,id){return typeof id==='string' && (k==='feeder'?/^(button|input_button|switch|script)\.[a-z0-9_]+$/:k==='temperature'?/^sensor\.[a-z0-9_]+$/:/^(sensor|binary_sensor)\.[a-z0-9_]+$/).test(id);}
  defaults(){const show={light:true,filter:true,aeration:true,brightness:true,color:true,details:true,temperature:!!this.cfg.temperature,water_quality:!!this.cfg.water_quality,feeder:!!this.cfg.feeder};for(const k of Object.keys(show)){if(typeof this.cfg.show?.[k]==='boolean')show[k]=this.cfg.show[k]};const entities={};for(const k of ['temperature','water_quality','feeder'])entities[k]=this.validEntity(k,this.cfg[k])?this.cfg[k]:'';return {background:'default',uploads:[],show,entities};}
  loadSettings(saved){const settings=this.defaults();try{if(saved&&typeof saved==='object'){
    for(const k of Object.keys(settings.show))if(typeof saved.show?.[k]==='boolean')settings.show[k]=saved.show[k];
    for(const k of Object.keys(settings.entities))if(saved.entities?.[k]===''||this.validEntity(k,saved.entities?.[k]))settings.entities[k]=saved.entities[k];
    settings.uploads=Array.isArray(saved.uploads)?saved.uploads.filter(b=>b&&typeof b.id==='string'&&/^upload-[a-z0-9-]+$/.test(b.id)&&typeof b.name==='string'&&typeof b.src==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.src)&&b.src.length<400000).slice(0,6):[];
    if(this.backgrounds(settings).some(b=>b.id===saved.background))settings.background=saved.background;
  }}catch{}return settings;}
  backgrounds(settings){return [...this.builtins,...settings.uploads];}
  selectedBackground(settings){return this.backgrounds(settings).find(b=>b.id===settings.background)||this.builtins[0];}
  applySettings(){if(!this.settings)return;const b=this.selectedBackground(this.settings),p=this.$('.photo');if(p.getAttribute('src')!==b.src)p.src=b.src;
    const show=this.settings.show,base=['light','filter','aeration'],extra=['temperature','water_quality','feeder'];
    for(const k of [...base,...extra])this.$('[data-key="'+k+'"]').hidden=!show[k];
    const num=base.filter(k=>show[k]).length;this.$('.widgets').hidden=num===0;this.$('.widgets').style.gridTemplateColumns='repeat('+Math.max(num,1)+',minmax(0,1fr))';
    this.$('.extras').hidden=!extra.some(k=>show[k]);
  }
  option(select,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);}
  async openSettings(){if(!this.settings||this.$('.settings').open||this.openingSettings)return;const store=this.serverStore;this.openingSettings=true;try{await store.refresh(true)}finally{this.openingSettings=false}if(store!==this.serverStore||this.$('.settings').open)return;this.draftRevision=store.revision;this.draft=JSON.parse(JSON.stringify(this.settings));this.settingsError('');this.refreshBackground();for(const el of this.shadowRoot.querySelectorAll('[data-show]'))el.checked=this.draft.show[el.dataset.show];this.fillEntities();this.settingsError(store.message());this.$('.gear').setAttribute('aria-expanded','true');this.$('.settings').showModal();}
  fillEntities(){for(const el of this.shadowRoot.querySelectorAll('[data-entity]')){const k=el.dataset.entity,current=this.draft.entities[k],states=this.ha?.states||{};el.replaceChildren();this.option(el,'','— Varlık seçilmedi —');const items=Object.keys(states).filter(id=>this.validEntity(k,id)).sort((a,b)=>a.localeCompare(b,'tr'));
    if(current&&!items.includes(current))items.unshift(current);for(const id of items){const n=states[id]?.attributes?.friendly_name;this.option(el,id,n&&n!==id?n+' · '+id:id+(states[id]?'':' (bulunamadı)'));}el.value=current;
  }}
  settingsError(msg){const el=this.$('.settings-error');el.textContent=msg;el.hidden=!msg;}
  refreshBackground(){if(!this.draft)return;const select=this.$('#bg-select'),b=this.selectedBackground(this.draft);select.replaceChildren();for(const x of this.backgrounds(this.draft))this.option(select,x.id,x.name);select.value=b.id;this.$('.background-preview').src=b.src;this.$('.remove').disabled=!b.id.startsWith('upload-')||!!this.uploading;this.$('.upload').disabled=!!this.uploading||this.draft.uploads.length>=6;this.$('.save').disabled=!!this.uploading||!!this.serverStore?.writing;}
  removeBackground(){if(!this.draft)return;const id=this.draft.background;if(!id.startsWith('upload-'))return;this.draft.uploads=this.draft.uploads.filter(b=>b.id!==id);this.draft.background='default';this.refreshBackground();this.settingsError('');}
  async uploadBackground(file){const draft=this.draft;if(!draft||this.uploading)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){this.settingsError('JPG, PNG veya WebP biçiminde, en fazla 12 MB bir görsel seç.');return;}if(draft.uploads.length>=6){this.settingsError('En fazla 6 özel arka plan eklenebilir.');return;}
    this.uploading=true;this.refreshBackground();this.settingsError('');let url;try{url=URL.createObjectURL(file);const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth||!img.naturalHeight)throw Error('geçersiz görsel');const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=667;const ctx=canvas.getContext('2d');ctx.fillStyle='#08151e';ctx.fillRect(0,0,1000,667);const scale=Math.max(1000/img.naturalWidth,667/img.naturalHeight);const w=img.naturalWidth*scale,h=img.naturalHeight*scale;ctx.drawImage(img,(1000-w)/2,(667-h)/2,w,h);let src=canvas.toDataURL('image/jpeg',.80);for(let q=.68;src.length>=390000&&q>=.32;q-=.12)src=canvas.toDataURL('image/jpeg',q);if(src.length>=390000)throw Error('çok büyük');if(this.draft!==draft)return;const id='upload-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);draft.uploads.push({id,name:file.name.slice(0,85),src});draft.background=id;
    }catch(e){if(this.draft===draft)this.settingsError('Görsel açılamadı veya sıkıştırılamadı. Daha küçük bir görsel dene.');}finally{if(url)URL.revokeObjectURL(url);this.uploading=false;this.refreshBackground();}
  }
  async saveSettings(){if(!this.draft||this.uploading||this.serverStore?.writing)return;
    const store=this.serverStore,draft=this.draft;
    this.$('.save').disabled=true;this.settingsError('Home Assistant sunucusuna kaydediliyor…');
    try{await store.write(draft,this.draftRevision);if(store===this.serverStore&&this.draft===draft)this.$('.settings').close();}
    catch(e){if(store===this.serverStore&&this.draft===draft)this.settingsError(e.message||'Sunucuya kayıt yapılamadı.');}
    finally{this.refreshBackground();}
  }
  feederAvailable(id,s){if(!id||!s||s.state==='unavailable')return false;const domain=id.split('.')[0];return ['button','input_button'].includes(domain)||(this.available(s)&&['script','switch'].includes(domain));}
  async feed(){const id=this.entityId('feeder'),s=this.entity('feeder');if(!this.feederAvailable(id,s)||!this.ha?.callService)return;const domain=id.split('.')[0],turnOff=domain==='switch'&&s.state==='on';if(!turnOff&&!window.confirm('Yemleme makinesini şimdi çalıştırmak istiyor musun?'))return;const action=['button','input_button'].includes(domain)?'press':turnOff?'turn_off':'turn_on';try{this.showError('');await this.ha.callService(domain,action,{entity_id:id});}catch{this.showError('Yemleme komutu gönderilemedi. Cihaz bağlantısını kontrol edin.');}}
  renderExtras(){for(const k of ['temperature','water_quality','feeder']){const id=this.entityId(k),s=this.entity(k),btn=this.$('[data-key="'+k+'"]'),valid=k==='feeder'?this.feederAvailable(id,s):!!s&&!['unknown','unavailable'].includes(s.state);let value=!id?'Varlık seçilmedi':!s?'Bulunamadı':!valid?'Erişilemiyor':String(s.state)+(s.attributes?.unit_of_measurement?' '+s.attributes.unit_of_measurement:'');if(k==='feeder'&&valid)value=id.startsWith('switch.')?(s.state==='on'?'Açık · kapat':'Kapalı · çalıştır'):'Yemle';btn.querySelector('small').textContent=value;btn.disabled=!valid;btn.classList.toggle('active',valid&&(k!=='feeder'||s.state==='on'));btn.title=btn.querySelector('strong').textContent+' — '+value;btn.setAttribute('aria-label',btn.title);}}
  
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
  moreInfo(k){const id=this.entityId(k);if(id)this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId:id}}));}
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
    const show=this.settings?.show||this.defaults().show;
    this.$('.brightness').hidden=!brightness||!show.brightness;
    this.$('.color').hidden=!color||!show.color;
    this.$('.more').hidden=!show.details;
    this.$('.adjust').hidden=!lightDomain||!led||(this.$('.brightness').hidden&&this.$('.color').hidden&&this.$('.more').hidden);
    this.renderExtras();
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
if(!customElements.get('akvaryum-panel-v21'))customElements.define('akvaryum-panel-v21',AkvaryumPanelV21);
if(typeof window!=='undefined'){
  window.customCards=window.customCards||[];
  if(!window.customCards.some(c=>c.type==='akvaryum-panel-v21'))window.customCards.push({type:'akvaryum-panel-v21',name:'Akvaryum Paneli V2.2',description:'Dinamik akvaryum, geliştirici menüsü, arka planlar ve ek araçlar',preview:true});
}
