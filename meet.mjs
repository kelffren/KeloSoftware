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
  const id=token(),host=token(),guest=token();
  rooms.set(id,{host,guest,expires:Date.now()+ttl,queues:{host:[],guest:[]},seq:0});
  s.set('Cache-Control','no-store').json({id,host,guest});
 });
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
  s.json(r.queues[role].filter(x=>x.id>after));
 });
}
