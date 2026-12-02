import {base,pub,candidateSessionKey} from '../core/seller-config.js';
import {request} from '../core/api-client.js';
import {subscribeRequests} from '../core/request-events.js';
let unsubscribe;
const form = document.querySelector('form');
const {email,password,confirmation} = form.elements;
const el = id => document.getElementById(id);
const title = document.querySelector('h1');
const login = el('login');
let session, checking = false, finished = false;
const resume = new URL(location.href).searchParams.has('sesion');
function showLogin() {
  title.textContent = 'Iniciar sesión';
  el('confirm').hidden = true;
  confirmation.disabled = true;
  password.autocomplete = 'current-password';
  password.removeAttribute('minlength');
  el('submit').textContent = 'Iniciar sesión';
  login.href = './';
  login.textContent = 'Solicitar acceso como vendedor';
}
if (resume) showLogin();
function remember(data) {
  session = data;
  unsubscribe?.();
  unsubscribe = subscribeRequests(data.access_token,check);
  sessionStorage.setItem(candidateSessionKey, data.refresh_token);
}
function auth(path, body) {
  return request(base + '/auth/v1/' + path, {method:'POST',headers:{apikey:pub,'Content-Type':'application/json'},body:JSON.stringify(body)});
}
function waiting(verify) {
  form.hidden = true;
  document.body.classList.add('pending');
  title.textContent = 'Estamos revisando tu solicitud';
  el('message').textContent = verify ? 'Revisa tu correo para confirmar la dirección. Después inicia sesión aquí para consultar tu solicitud.' : 'Tu solicitud ha sido enviada correctamente. Estamos esperando la aprobación de un administrador';
  el('state').textContent = 'Pendiente de aprobación';
  login.href = '?sesion=1';
  login.textContent = 'Consultar mi solicitud';
  login.hidden = !verify;
}
function end(state) {
  finished = true;
  unsubscribe?.();
  form.hidden = true;
  document.body.classList.remove('pending');
  sessionStorage.removeItem(candidateSessionKey);
  login.hidden = false;
  login.href = '../';
  login.textContent = 'Entrar a KELO Business OS';
  login.className = 'primary';
  if (state === 'approved') {
    title.textContent = '¡Bienvenido a KELO!';
    el('message').textContent = 'Tu solicitud ha sido aprobada. Ya puedes acceder con tus credenciales';
    el('state').textContent = '';
    setTimeout(()=>location.assign(login.href),3000);
  } else {
    title.textContent = 'Solicitud rechazada';
    el('message').textContent = 'El administrador ha rechazado tu solicitud de acceso.';
    el('state').textContent = '';
    login.hidden = true;
  }
}
async function check() {
  if (checking || finished || document.hidden) return;
  const refresh = sessionStorage.getItem(candidateSessionKey);
  if (!refresh) return;
  checking = true;
  try {
    if (!session || session.expires_at < Date.now()/1000 + 60)
      remember(await auth('token?grant_type=refresh_token',{refresh_token:refresh}));
    const rows = await request(base+'/rest/v1/kelo_seller_requests?select=status&user_id=eq.'+encodeURIComponent(session.user.id),{headers:{apikey:pub,Authorization:'Bearer '+session.access_token},cache:'no-store'});
    if (!rows.length && (session.user.app_metadata?.kelo_admin || session.user.app_metadata?.kelo_seller)) { location.replace('../'); return; }
    if (!rows.length) throw Error('No se encontró una solicitud para esta cuenta.');
    if (rows[0].status === 'pending') waiting(false);
    else end(rows[0].status);
  } catch (e) {
    if ([400,401].includes(e.httpStatus)) {
      sessionStorage.removeItem(candidateSessionKey);
      location.replace('?sesion=1');
    } else el('message').textContent = 'No se pudo consultar tu solicitud. Volveremos a intentarlo.';
  } finally { checking = false; }
}
el('show').onclick = () => {
  const visible = password.type === 'password';
  password.type = confirmation.type = visible ? 'text' : 'password';
  el('show').textContent = visible ? 'Ocultar contraseña' : 'Mostrar contraseña';
  el('show').setAttribute('aria-pressed',String(visible));
};
confirmation.oninput = password.oninput = () => confirmation.setCustomValidity('');
form.onsubmit = async event => {
  event.preventDefault();
  if (el('submit').disabled) return;
  if (!resume && password.value !== confirmation.value) {
    confirmation.setCustomValidity('Las contraseñas deben coincidir.');
    confirmation.reportValidity(); return;
  }
  el('submit').disabled = true;
  el('message').textContent = resume ? 'Iniciando sesión…' : 'Enviando solicitud…';
  try {
    const data = await auth(resume ? 'token?grant_type=password' : 'signup?redirect_to='+encodeURIComponent(new URL('./?sesion=1',location.href)), {email:email.value.trim(),password:password.value});
    form.reset();
    if (data.access_token) { remember(data); await check(); }
    else waiting(true);
  } catch(e) {
    el('message').textContent = e.httpStatus === 429 ? 'Demasiados intentos. Espera unos minutos.' : resume ? 'Comprueba tus credenciales y confirma tu correo.' : 'No se pudo enviar la solicitud. Comprueba el correo y la contraseña o inicia sesión si ya tienes cuenta.';
  } finally { el('submit').disabled = false; }
};
const callback = new URLSearchParams(location.hash.slice(1));
if (callback.has('refresh_token')) {
  sessionStorage.setItem(candidateSessionKey,callback.get('refresh_token'));
  history.replaceState(null,'',location.pathname+location.search);
}
check();
setInterval(check,15000);
document.addEventListener('visibilitychange',check);
