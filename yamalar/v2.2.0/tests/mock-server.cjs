module.exports=function mockServer(){
 const records=new Map();
 const api={records,fail:false,user:{is_admin:true},async callWS(msg){
   const row=records.get(msg.key)||{settings:null,revision:0};
   const found=row.settings!==null;
   if(msg.type.endsWith('/get'))return msg.known_revision===row.revision?{found,revision:row.revision,unchanged:true}:{found,revision:row.revision,settings:structuredClone(row.settings)};
   if(api.fail)throw Error('Disk hatası');
   if(!api.user.is_admin)throw {code:'unauthorized',message:'Yönetici gerekli'};
   if(msg.expected_revision!==row.revision)throw {code:'conflict',message:'conflict'};
   const next={revision:row.revision+1,settings:msg.type.endsWith('/reset')?null:structuredClone(msg.settings)};
   records.set(msg.key,next);
   return {revision:next.revision,found:next.settings!==null};
 }};
 return api;
};
