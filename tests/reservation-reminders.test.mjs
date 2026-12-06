import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reservationTimes,localDateTime } from '../site/core/reservation-reminders.js';
process.env.TZ='America/New_York';
test('confirmation on previous calendar day, 10 AM New York',()=>{
 const r=reservationTimes('2026-12-08T15:00',new Date('2026-12-05T12:00:00-05:00'));
 assert.equal(r.sale,'2026-12-08T20:00:00.000Z');
 assert.equal(r.confirmation,'2026-12-07T15:00:00.000Z');
 assert.equal(r.timezone,'America/New_York');
});
test('short notice confirmation is immediate',()=>{
 const now=new Date('2026-12-08T12:00:00-05:00');
 assert.equal(reservationTimes('2026-12-08T15:00',now).confirmation,now.toISOString());
});
test('spring DST transition preserves local confirmation hour',()=>{
 const r=reservationTimes('2027-03-14T15:00',new Date('2027-03-10T00:00:00Z'));
 assert.equal(r.confirmation,'2027-03-13T15:00:00.000Z');
 assert.equal(r.sale,'2027-03-14T19:00:00.000Z');
});
test('invalid or overdue sales rejected',()=>{
 assert.throws(()=>reservationTimes('bad'));
 assert.throws(()=>reservationTimes('2020-01-01T12:00'));
});
test('datetime input gets local time rather than UTC',()=>{
 assert.equal(localDateTime(new Date('2026-12-08T20:00:00Z')),'2026-12-08T15:00');
});
test('source contract: atomic reserve, permission and worker; not a simulated notification',()=>{
 const sql=readFileSync(new URL('../supabase/migrations/20261206015000_smart_notifications.sql',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../site/commercial.js',import.meta.url),'utf8');
 const worker=readFileSync(new URL('../site/sw.js',import.meta.url),'utf8');
 assert.match(sql,/for update/);assert.match(sql,/enable row level security/);
 assert.match(sql,/on conflict\(task_id,device_id\)/);
 assert.match(ui,/rpc\('reserve'/);assert.match(ui,/Activar avisos/);
 assert.match(worker,/showNotification/);assert.match(worker,/notificationclick/);
});
test('runtime protects stable VAPID config and test notifications',()=>{
 const sql=readFileSync(new URL('../supabase/migrations/20261206021000_notification_runtime.sql',import.meta.url),'utf8');
 const edge=readFileSync(new URL('../supabase/functions/kelo-reminders/index.ts',import.meta.url),'utf8');
 assert.match(sql,/vault\.create_secret/);
 assert.match(sql,/pg_advisory_xact_lock/);
 assert.match(sql,/where public\.kelo_reminder_pending\(\)/);
 assert.match(sql,/last_test_at<now\(\)-interval '1 minute'/);
 assert.match(edge,/db\.auth\.getUser/);
 assert.match(edge,/timingSafeEqual/);
 assert.match(edge,/kind: 'test'/);
});
