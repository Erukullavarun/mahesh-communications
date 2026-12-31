'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),edge=path.join(root,'supabase','functions','mahesh-api');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {schema}=require('../live-server');
fs.mkdirSync(edge,{recursive:true});
fs.writeFileSync(path.join(root,'supabase','schema.sql'),`-- Apply only in the dedicated Mahesh Communications project.
BEGIN;
CREATE SCHEMA IF NOT EXISTS mahesh;
REVOKE ALL ON SCHEMA mahesh FROM PUBLIC, anon, authenticated;
SET LOCAL search_path=mahesh,pg_catalog;
${schema}
DO $$ DECLARE t record; BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='mahesh' AND tablename IN ('mc_users','mc_sessions','mc_limits','mc_services','mc_enquiries','mc_logs','mc_notification_reads') LOOP
  EXECUTE format('ALTER TABLE mahesh.%I ENABLE ROW LEVEL SECURITY',t.tablename);
  EXECUTE format('REVOKE ALL ON TABLE mahesh.%I FROM PUBLIC, anon, authenticated',t.tablename);
 END LOOP;
END $$;
COMMIT;
`);
let live=read('live-server.js').replace("'use strict';","import {Buffer} from 'node:buffer';\nimport crypto from 'node:crypto';")
.replace("const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');","")
.replace("const {assets,mime,customerPanelPage}=require('./customer-page');","")
.replace("const checklist=require('./requirements');","import checklist from './requirements.mjs';");
live=live.replace(/   if\(apiOnly\)fail\('Not found\.',404\);[\s\S]*?  }catch\(e\)/,"   fail('Not found.',404);\n  }catch(e)");
live=live.replace("return apiOnly?handler:http.createServer({keepAliveTimeout:65000,headersTimeout:70000},handler);","return handler;");
live=live.slice(0,live.indexOf('async function start()'))+'\nexport {createApp,validate,schema};\n';
fs.writeFileSync(path.join(edge,'core.mjs'),live);
fs.writeFileSync(path.join(edge,'requirements.mjs'),'export default '+JSON.stringify(require('../requirements'),null,2)+';\n');
