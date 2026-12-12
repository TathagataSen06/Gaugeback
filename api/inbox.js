const {endpoint,checkTicket,secret,json}=require('../server/http');
const {transact}=require('../server/storage');
const {view,update}=require('../server/requests');
module.exports=endpoint(['GET','POST'],async req=>{
  const token=/^Bearer ([a-z0-9.-]+)$/.exec(req.headers.authorization||'')?.[1];
  checkTicket(token,'owner',secret('GB_OWNER_KEY'),10*60000);
  return transact(req.method==='GET'?view:update(await json(req)));
});
