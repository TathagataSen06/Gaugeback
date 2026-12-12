const {endpoint,secret}=require('../server/http');
const {transact}=require('../server/storage');
module.exports=endpoint(['GET'],async()=>{
  secret('GB_OWNER_KEY');
  await transact(()=>({write:false,result:true}));
  return {status:'ready',inbox:'private',version:1};
});
