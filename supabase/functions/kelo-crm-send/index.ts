const env = (name: string) => Deno.env.get(name) || "";
const base = env("SUPABASE_URL");
const account = env("WHATSAPP_PHONE_NUMBER_ID");
const service = env("SUPABASE_SERVICE_ROLE_KEY");
const headers = {apikey: service, Authorization: "Bearer " + service, "Content-Type": "application/json"};
const cors = {"Access-Control-Allow-Origin":"https://kelffren.github.io", "Access-Control-Allow-Headers":"authorization,apikey,content-type", "Access-Control-Allow-Methods":"POST,OPTIONS"};
const reply = (value: unknown, status = 200) => Response.json(value, {status, headers:cors});
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null,{status:204,headers:cors});
  if (req.method !== "POST") return reply({error:"Método inválido"},405);
  try {
    const auth = await fetch(base+"/auth/v1/user",{headers:{apikey:env("SUPABASE_ANON_KEY"), Authorization:req.headers.get("authorization") || ""}});
    if (!auth.ok) return reply({error:"Sesión inválida"},401);
    const {id: actor} = await auth.json();
    const {id,request_id,text} = await req.json();
    if (typeof text !== "string" || !text.trim() || text.length > 4096) return reply({error:"Mensaje inválido"},400);
    const reservation = await fetch(base+"/rest/v1/rpc/kelo_crm_reserve_send",{method:"POST",headers,
      body:JSON.stringify({p_id:id,p_actor:actor,p_account:account,p_request:request_id})});
    if (!reservation.ok) {
      const err = await reservation.json();
      return reply({error: err.code === "23505" ? "Envío ya registrado. Comprueba el historial." :
        err.message === "Fuera de la ventana de 24 horas" ? err.message : "Envío no autorizado"},409);
    }
    const peer = await reservation.json();
    const response = await fetch("https://graph.facebook.com/v23.0/"+account+"/messages",{method:"POST",
      headers:{Authorization:"Bearer "+env("WHATSAPP_ACCESS_TOKEN"),"Content-Type":"application/json"},
      body:JSON.stringify({messaging_product:"whatsapp",to:peer,type:"text",text:{body:text}})});
    const meta = await response.json();
    if (!response.ok) return reply({error:"Meta rechazó el mensaje",code:meta.error?.code},502);
    const messageId = meta.messages?.[0]?.id;
    if (!messageId) return reply({error:"Resultado incierto. Comprueba WhatsApp antes de reenviar."},502);
    const saved = await fetch(base+"/rest/v1/kelo_messages",{method:"POST",headers:{...headers,Prefer:"resolution=ignore-duplicates"},
      body:JSON.stringify({account,peer,id:messageId,direction:"out",body:text,sender_id:actor,ts:Date.now()})});
    return reply({sent:true,stored:saved.ok});
  } catch {
    return reply({error:"Resultado incierto. Comprueba el historial antes de reenviar."},503);
  }
});
