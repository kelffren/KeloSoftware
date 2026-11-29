import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const fail = async (sql, pattern) => {
  let caught = false;
  try { await db.exec(sql); } catch (error) { caught = pattern.test(error.message); if (!caught) throw error; }
  assert.equal(caught, true, sql);
};
const claims = (id, admin=false) => JSON.stringify({ sub: id, app_metadata: admin ? { kelo_admin: true } : {} }).replaceAll("'", "''");
const as = async (id, admin, fn) => {
  await db.exec(`select set_config('request.jwt.claims', '${claims(id, admin)}', false); set role authenticated;`);
  try { return await fn(); }
  finally { await db.exec('reset role'); }
};
const call = (action, data={}) => db.query('select public.kelo_connect($1,$2::jsonb) as j', [action, JSON.stringify(data)]).then(r => r.rows[0].j);

await db.exec(`
create schema if not exists auth;
create table auth.users(id uuid primary key, raw_app_meta_data jsonb);
create or replace function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub')::uuid $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
create role authenticated; create role anon;
grant usage on schema public, auth to authenticated, anon;
grant execute on function auth.uid(), auth.jwt() to authenticated, anon;
create table public.kelo_team(user_id uuid primary key, display_name text not null, active boolean not null);
create table public.kelo_crm_events(id bigint generated always as identity primary key, opportunity_id uuid, actor uuid, kind text not null, data jsonb not null, created_at timestamptz not null default now());
create table public.kelo_assignments(account text, peer text, seller_id uuid);
create table public.kelo_opportunities(id uuid, account text, peer text, stage text);
`);
const a = '11111111-1111-4111-8111-111111111111';
const b = '22222222-2222-4222-8222-222222222222';
const boss = '33333333-3333-4333-8333-333333333333';
const outsider = '44444444-4444-4444-8444-444444444444';
await db.exec(`insert into public.kelo_team(user_id, display_name, active) values ('${a}','Ana',true),('${b}','Bruno',true)`);
await db.exec(readFileSync(new URL('../supabase/migrations/20261129060000_kelo_connect.sql', import.meta.url), 'utf8'));

await fail(`select set_config('request.jwt.claims','{}',false); set role anon; select public.kelo_connect('home','{}'::jsonb)`, /permission denied|Acceso denegado/);
await db.exec('reset role');
await as(outsider, false, () => fail(`select public.kelo_connect('home','{}'::jsonb)`, /Acceso denegado/));

let homeA = await as(a, false, () => call('home'));
assert.equal(homeA.rooms.filter(r => r.slug==='administracion').length, 0);
assert.ok(homeA.rooms.some(r => r.slug==='general'));
assert.equal(homeA.people.some(p => p.name==='Bruno'), true);
const adminRoom = (await db.query(`select id from public.kelo_connect_rooms where slug='administracion'`)).rows[0].id;
await as(a, false, () => fail(`select public.kelo_connect('thread', jsonb_build_object('room','${adminRoom}'))`, /no disponible/));
await as(boss, true, async () => {
  const home = await call('home');
  assert.ok(home.rooms.some(r => r.slug==='administracion'));
  await call('send', { room: adminRoom, body: 'Nota interna de administración' });
});
const leaked = await as(a, false, () => db.query(`select count(*)::int n from public.kelo_connect_messages where room_id='${adminRoom}'`));
assert.equal(leaked.rows[0].n, 0);
const anuncios = (await db.query(`select id from public.kelo_connect_rooms where slug='anuncios'`)).rows[0].id;
await as(a, false, () => fail(`select public.kelo_connect('send', jsonb_build_object('room','${anuncios}','body','hola'))`, /No puedes publicar/));
await as(boss, true, () => call('send', { room: anuncios, body: 'Aviso oficial' }));

await as(a, false, () => call('request_dm', { user: b }));
let homeB = await as(b, false, () => call('home'));
assert.equal(homeB.incoming.length, 1);
assert.equal(homeB.notifications.some(n => n.kind==='request'), true);
const room = (await as(b, false, () => call('accept', { id: homeB.incoming[0].id }))).room;
const sent = await as(a, false, () => call('send', { room, body: 'Hola Bruno', client_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', reply_to: null }));
const again = await as(a, false, () => call('send', { room, body: 'Hola Bruno', client_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' }));
assert.equal(again.duplicate, true); assert.equal(again.id, sent.id);
await as(b, false, () => call('read', { room, message: sent.id }));
let threadA = await as(a, false, () => call('thread', { room }));
const mine = threadA.messages.find(m => m.id===sent.id);
assert.equal(mine.body, 'Hola Bruno');
assert.equal(threadA.members.find(m => m.id===b).last_read_id, sent.id);
await as(a, false, () => call('edit', { message: sent.id, body: 'Hola Bruno, editado' }));
await as(b, false, () => fail(`select public.kelo_connect('edit', jsonb_build_object('message',${sent.id},'body','no'))`, /No puedes editar/));
await as(b, false, () => call('react', { message: sent.id, emoji: '👍' }));
await as(a, false, () => call('react', { message: sent.id, emoji: '👍' }));
await as(a, false, () => call('react', { message: sent.id, emoji: '👍' }));
threadA = await as(a, false, () => call('thread', { room }));
assert.equal(threadA.messages.find(m => m.id===sent.id).reactions.find(r => r.emoji==='👍').count, 1);
const outsiderRead = await as(outsider, false, () => db.query('select count(*)::int n from public.kelo_connect_messages'));
assert.equal(outsiderRead.rows[0].n, 0);
await as(outsider, false, () => fail(`select public.kelo_connect('thread', jsonb_build_object('room','${room}'))`, /Acceso denegado|no disponible/));

await as(a, false, () => call('block', { user: b }));
await as(b, false, () => fail(`select public.kelo_connect('send', jsonb_build_object('room','${room}','body','sigues ahi'))`, /No se puede contactar/));
await as(a, false, () => call('unblock', { user: b }));
await as(b, false, () => call('send', { room, body: '@Ana revisión' }));
homeA = await as(a, false, () => call('home'));
assert.equal(homeA.notifications.some(n => n.kind==='mention'), true);
const found = await as(a, false, () => call('search', { room, q: 'editado' }));
assert.equal(found.messages.length, 1);

const group = await as(a, false, () => call('group_create', { name: 'Cierre semanal', description: 'Privado del equipo', visibility: 'private' }));
await as(a, false, () => call('invite', { room: group.room, user: b }));
homeB = await as(b, false, () => call('home'));
const invite = homeB.incoming.find(i => i.kind==='group');
await as(b, false, () => fail(`select public.kelo_connect('thread', jsonb_build_object('room','${group.room}'))`, /no disponible/));
await as(b, false, () => call('accept', { id: invite.id }));
await as(b, false, () => call('send', { room: group.room, body: 'entro' }));
await as(a, false, () => call('role', { room: group.room, user: b, role: 'moderator' }));
await as(a, false, () => call('transfer', { room: group.room, user: b }));
await as(a, false, () => call('leave', { room: group.room }));
await as(b, false, () => call('kick', { room: group.room, user: a }).catch(error => { if (!/no está|No puedes|Miembro/.test(error.message) && !/0 rows|no disponible/i.test(error.message)) throw error; }));
const publicGroup = await as(a, false, () => call('group_create', { name: 'Sala abierta', description: '', visibility: 'public' }));
await as(b, false, () => call('join', { room: publicGroup.room }));
const joined = await as(b, false, () => call('thread', { room: publicGroup.room }));
assert.equal(joined.members.some(m => m.id===b), true);
await as(b, false, () => call('mute', { room: publicGroup.room, muted: true }));

const ticket = await as(a, false, () => call('upload_ticket', { room, name: 'ficha.pdf', mime: 'application/pdf', bytes: 1200 }));
assert.ok(ticket.path.startsWith(`${room}/${a}/`));
await as(a, false, () => fail(`select public.kelo_connect('upload_ticket', jsonb_build_object('room','${room}','name','x.exe','mime','application/x-msdownload','bytes',10))`, /no permitido/));
const canOwner = await as(a, false, () => db.query(`select public.kelo_connect_can_read_object('${ticket.path}') ok`));
assert.equal(canOwner.rows[0].ok, true);
const canOther = await as(outsider, false, () => db.query(`select public.kelo_connect_can_read_object('${ticket.path}') ok`));
assert.equal(canOther.rows[0].ok, false);

await as(a, false, () => call('profile_set', { bio: 'Cierro con calma.', status_text: 'En ruta', stats_visible: false }));
await as(a, false, () => fail(`select public.kelo_connect('profile_set', jsonb_build_object('showcase', jsonb_build_array(gen_random_uuid())))`, /No hay logros/));
let profile = await as(b, false, () => call('profile', { user: a }));
assert.equal(profile.stats, null); assert.equal(profile.role_label, 'Vendedor'); assert.equal(profile.medals.length, 0);
await db.exec(`insert into public.kelo_assignments values ('acct','15550001111','${a}'); insert into public.kelo_opportunities values (gen_random_uuid(),'acct','15550001111','won')`);
await as(a, false, () => call('profile_set', { stats_visible: true }));
profile = await as(b, false, () => call('profile', { user: a }));
assert.equal(profile.stats.won, 1); assert.equal(JSON.stringify(profile).includes('15550001111'), false);

await db.exec(`insert into public.kelo_crm_events(opportunity_id, actor, kind, data) values (gen_random_uuid(),'${a}','profile','{"stage":"won","previous_stage":"negotiation","tags":"15550001111"}')`);
await db.exec(`insert into public.kelo_team(user_id, display_name, active) values ('55555555-5555-4555-8555-555555555555','Clara',true)`);
const ventas = await db.query(`select body from public.kelo_connect_messages m join public.kelo_connect_rooms r on r.id=m.room_id where r.slug='ventas' and body like 'Venta cerrada%'`);
assert.equal(ventas.rows.length, 1); assert.equal(ventas.rows[0].body.includes('1555'), false);
const welcome = await db.query(`select body from public.kelo_connect_messages m join public.kelo_connect_rooms r on r.id=m.room_id where r.slug='general' and body like 'Nuevo vendedor%'`);
assert.equal(welcome.rows.some(row => row.body.includes('Clara')), true);
await as(a, false, () => call('typing', { room }));
await as(a, false, () => call('presence', { state: 'online' }));
const live = await as(b, false, () => call('thread', { room }));
assert.equal(live.typing.some(t => t.id===a), true);
await as(boss, true, async () => { const audit = await call('audit'); assert.ok(audit.events.length > 0); });
await as(a, false, () => fail(`select public.kelo_connect('audit','{}'::jsonb)`, /Acceso denegado/));
console.log('connect database PASS');
