// KELO Business OS · Alta de vendedores con permiso (vendedor o administrador).
// La Edge Function kelo-team-create no acepta rol: siempre crea un vendedor.
// Para que nazca administrador se crea, se identifica por diferencia de IDs
// en el directorio, se promueve con kelo-team-edit (manage/promote) y se
// verifica con action:'get' que role==='admin' antes de declarar éxito.
// Si la promoción o la verificación fallan, el resultado lo dice tal cual:
// creado como vendedor, sin permiso de administrador, con el error y el ID
// para poder reintentar la promoción sin recrear la cuenta.

export async function promoteSellerToAdmin({ id, promote, getSeller }) {
  await promote(id);
  const data = await getSeller(id);
  if (!data || data.role !== 'admin') {
    throw Error('la verificación no confirmó el permiso de administrador');
  }
  return data;
}

export async function createSellerWithRole({ role, payload, create, list, promote, getSeller }) {
  if (role !== 'admin') {
    await create(payload);
    return { created: true, admin: false, id: null };
  }
  const before = new Set((await list()).map((row) => row.user_id));
  await create(payload);
  let id = null;
  try {
    const fresh = (await list()).filter((row) => row.user_id && !before.has(row.user_id));
    if (fresh.length !== 1) {
      throw Error('no se pudo identificar al vendedor recién creado en el directorio');
    }
    id = fresh[0].user_id;
    await promoteSellerToAdmin({ id, promote, getSeller });
    return { created: true, admin: true, id };
  } catch (error) {
    return { created: true, admin: false, id, error: error.message };
  }
}
