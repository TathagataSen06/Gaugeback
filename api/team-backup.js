'use strict';
const {timingSafeEqual}=require('node:crypto');
const {secret,endpoint,requireThat}=require('../server/http');
const {daily}=require('../server/team-store');
const {cleanInbox}=require('../server/storage');
module.exports=endpoint(['GET'],async req=>{
  const want=Buffer.from('Bearer '+secret('CRON_SECRET'));
  const got=Buffer.from(req.headers.authorization||'');
  requireThat(got.length===want.length&&timingSafeEqual(got,want),'Unauthorized.',401);
  const store=require('@vercel/blob');
  // Run independently so a backup problem never prevents a retention sweep.
  const [backup,cleanup]=await Promise.allSettled([daily(store),cleanInbox(store)]);
  requireThat(backup.status==='fulfilled'&&!backup.value.failed,'Some company backups failed.',503);
  requireThat(cleanup.status==='fulfilled','Inbox cleanup failed.',503);
  return {...backup.value,cleanup:true};
});
