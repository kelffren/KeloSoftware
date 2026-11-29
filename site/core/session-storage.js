export function createSessionStorage(storage, status, name='kelo.auth.v1') {
 return {
  forget(){try{storage.removeItem(name)}catch{}},
  read(){return JSON.parse(storage.getItem(name)||'null')},
  save(token){try{storage.setItem(name,JSON.stringify({refresh_token:token}))}catch{status('No se pudo recordar la sesión en este navegador')}}
 };
}
export function authorized(user){return user?.app_metadata?.kelo_admin===true || user?.app_metadata?.kelo_seller===true}
