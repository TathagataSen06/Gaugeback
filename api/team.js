'use strict';
const {endpoint,json}=require('../server/http');
const {dispatch,TTL}=require('../server/team');
module.exports=endpoint(['POST'],async (req,res)=>{
  const input=await json(req);
  const session=/(?:^|;\s*)__Host-gb-team=([^;]+)/.exec(req.headers.cookie||'')?.[1];
  const {body,sid}=await dispatch(require('@vercel/blob'),input,session);
  if(sid!==undefined){
    res.setHeader('Set-Cookie','__Host-gb-team='+sid+'; Path=/; Max-Age='+(sid?TTL/1000:0)+'; HttpOnly; Secure; SameSite=Strict');
  }
  return body;
});
