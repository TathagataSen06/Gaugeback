const {endpoint,issue,secret,json}=require('../server/http');
const {transact}=require('../server/storage');
const {insert}=require('../server/requests');
module.exports=endpoint(['GET','POST'],async req=>{
  if(req.method==='GET')return {ticket:issue('form',secret())};
  const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||'unknown').split(',')[0].slice(0,64);
  return transact(insert(await json(req),ip));
});
