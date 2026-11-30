import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
export function mountMeet(app,adminKey){
 const rooms=new Map(), ttl=3600000;
 const token=()=>randomBytes(32).toString('hex');
 const hash=x=>createHash('sha256').update(x).digest();
 const equal=(a,b)=>typeof a==='string'&&timingSafeEqual(hash(a),hash(b));
 const sweep=()=>{for(const [id,r] of rooms)if(r.expires<Date.now())rooms.delete(id)};
 app.post('/meet-api/create',(q,s)=>{
  if(!equal(q.get('authorization'),'Bearer '+adminKey))return s.sendStatus(401);
  sweep();if(rooms.size>=100)return s.sendStatus(429);
  const id=token(),host=token(),guest=token(),code=randomBytes(16).toString('base64url');
  rooms.set(id,{host,guest,code,expires:Date.now()+ttl,queues:{host:[],guest:[]},seq:0});
  s.set('Cache-Control','no-store').json({id,host,guest,guestPath:'/m/'+code});
 });
 app.get('/m/:code',(q,s)=>{s.set('Cache-Control','no-store');s.set('Referrer-Policy','no-referrer');s.set('X-Robots-Tag','noindex, nofollow');sweep();if(!/^[A-Za-z0-9_-]{22}$/.test(q.params.code))return s.sendStatus(404);for(const [id,r] of rooms)if(equal(q.params.code,r.code))return s.redirect(302,'/meet.html#'+new URLSearchParams({id,key:r.guest,role:'guest'}));return s.status(404).send('La invitación ha caducado o no existe. Solicita un nuevo enlace.');});
 app.use('/meet-api/:id',(q,s,n)=>{
  sweep();s.set('Cache-Control','no-store');
  const r=rooms.get(q.params.id),k=q.get('authorization')?.slice(7);
  if(!r)return s.sendStatus(404);
  const role=equal(k,r.host)?'host':equal(k,r.guest)?'guest':null;
  if(!role)return s.sendStatus(403);
  q.meet={r,role};n();
 });
 app.post('/meet-api/:id/signal',(q,s)=>{
  const {r,role}=q.meet, {type,data}=q.body||{};
  if(!['ready','offer','answer','ice','leave'].includes(type))return s.sendStatus(400);
  const queue=r.queues[role==='host'?'guest':'host'];
  if(queue.length>=512)return s.sendStatus(429);
  queue.push({id:++r.seq,type,data});s.json({ok:true});
 });
 app.get('/meet-api/:id/signal',(q,s)=>{
  const {r,role}=q.meet,after=Number(q.query.after||0);
  if(!Number.isSafeInteger(after)||after<0||after>r.seq)return s.sendStatus(400);
  const queue=r.queues[role];
  // Acknowledged signals can be discarded; keep unacknowledged messages for retry.
  while(queue.length&&queue[0].id<=after)queue.shift();
  s.json(queue);
 });
}
