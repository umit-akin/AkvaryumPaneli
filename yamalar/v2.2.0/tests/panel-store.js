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
