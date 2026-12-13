'use strict';
const {timingSafeEqual}=require('node:crypto');
const {secret,endpoint,requireThat}=require('../server/http');
const {daily}=require('../server/team-store');
module.exports=endpoint(['GET'],async req=>{
  const want=Buffer.from('Bearer '+secret('CRON_SECRET'));
  const got=Buffer.from(req.headers.authorization||'');
  requireThat(got.length===want.length&&timingSafeEqual(got,want),'Unauthorized.',401);
  const status=await daily(require('@vercel/blob'));
  requireThat(!status.failed,'Some company backups failed.',503);
  return status;
});
