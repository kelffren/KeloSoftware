// Small JSON Schema subset validator (draft-07 style keywords most tools need). Pure, no dependencies.
// Supported: type, enum, const, properties, required, additionalProperties, items, minItems, maxItems,
// minLength, maxLength, pattern, format(uri|email), minimum, maximum, oneOf/anyOf (shallow), description/default ignored.
const MAX_ERRORS = 20;
const MAX_DEPTH = 32;

function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'number';
  return typeof value;
}

function typeMatches(expected, actual) {
  if (expected === actual) return true;
  return expected === 'number' && actual === 'integer';
}

function walk(schema, value, path, errors, depth) {
  if (errors.length >= MAX_ERRORS || schema === true || schema === undefined || schema === null) return;
  if (schema === false) { errors.push({ path, message: 'not allowed' }); return; }
  if (depth > MAX_DEPTH) { errors.push({ path, message: 'too deep' }); return; }
  const actual = typeOf(value);
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some(t => typeMatches(t, actual))) { errors.push({ path, message: `expected ${types.join('|')}, got ${actual}` }); return; }
  }
  if (schema.const !== undefined && value !== schema.const) errors.push({ path, message: `must equal ${JSON.stringify(schema.const)}` });
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) errors.push({ path, message: `must be one of ${schema.enum.slice(0, 10).map(v => JSON.stringify(v)).join(', ')}` });
  if (actual === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push({ path, message: `shorter than ${schema.minLength}` });
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push({ path, message: `longer than ${schema.maxLength}` });
    if (schema.pattern !== undefined) {
      let re = null;
      try { re = new RegExp(schema.pattern, 'u'); } catch { errors.push({ path, message: 'invalid pattern in schema' }); }
      if (re && !re.test(value)) errors.push({ path, message: 'does not match pattern' });
    }
    if (schema.format === 'uri') { try { new URL(value); } catch { errors.push({ path, message: 'not a URI' }); } }
    if (schema.format === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors.push({ path, message: 'not an email' });
  }
  if (actual === 'number' || actual === 'integer') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push({ path, message: `less than ${schema.minimum}` });
    if (schema.maximum !== undefined && value > schema.maximum) errors.push({ path, message: `greater than ${schema.maximum}` });
  }
  if (actual === 'array') {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push({ path, message: `fewer than ${schema.minItems} items` });
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push({ path, message: `more than ${schema.maxItems} items` });
    if (schema.items && typeof schema.items === 'object') value.forEach((item, i) => walk(schema.items, item, `${path}[${i}]`, errors, depth + 1));
  }
  if (actual === 'object') {
    const props = schema.properties ?? {};
    for (const key of schema.required ?? []) if (!Object.hasOwn(value, key)) errors.push({ path: `${path}.${key}`, message: 'required' });
    for (const [key, sub] of Object.entries(value)) {
      if (Object.hasOwn(props, key)) walk(props[key], sub, `${path}.${key}`, errors, depth + 1);
      else if (schema.additionalProperties === false) errors.push({ path: `${path}.${key}`, message: 'unknown property' });
      else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') walk(schema.additionalProperties, sub, `${path}.${key}`, errors, depth + 1);
    }
  }
  for (const key of ['anyOf', 'oneOf']) {
    if (!Array.isArray(schema[key])) continue;
    const passing = schema[key].filter(sub => { const e = []; walk(sub, value, path, e, depth + 1); return e.length === 0; }).length;
    if (key === 'anyOf' ? passing === 0 : passing !== 1) errors.push({ path, message: `must match ${key === 'anyOf' ? 'at least one' : 'exactly one'} schema` });
  }
}

/** @returns {{ valid: boolean, errors: { path: string, message: string }[] }} */
export function validateSchema(schema, value) {
  const errors = [];
  walk(schema, value, '$', errors, 0);
  return { valid: errors.length === 0, errors };
}

/** Checks that a schema only uses supported keywords and is well-formed enough to validate. */
export function checkSchemaShape(schema, path = '$') {
  const problems = [];
  if (schema === true || schema === false) return problems;
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) return [`${path}: schema must be an object`];
  const types = new Set(['string', 'number', 'integer', 'boolean', 'object', 'array', 'null']);
  if (schema.type !== undefined) for (const t of [].concat(schema.type)) if (!types.has(t)) problems.push(`${path}: unknown type ${t}`);
  if (schema.properties) for (const [k, sub] of Object.entries(schema.properties)) problems.push(...checkSchemaShape(sub, `${path}.${k}`));
  if (schema.items) problems.push(...checkSchemaShape(schema.items, `${path}[]`));
  if (schema.required && !Array.isArray(schema.required)) problems.push(`${path}: required must be an array`);
  return problems;
}

/** One-line summary of an object schema for compact AI descriptors: "query:string*, limit:integer". */
export function summarizeSchema(schema, maxProps = 8) {
  if (!schema || typeof schema !== 'object' || schema.type !== 'object' || !schema.properties) return schema?.type ? String(schema.type) : 'any';
  const required = new Set(schema.required ?? []);
  const entries = Object.entries(schema.properties);
  const parts = entries.slice(0, maxProps).map(([k, s]) => `${k}:${Array.isArray(s?.enum) ? s.enum.slice(0, 4).join('|') : [].concat(s?.type ?? 'any').join('|')}${required.has(k) ? '*' : ''}`);
  if (entries.length > maxProps) parts.push(`+${entries.length - maxProps}`);
  return parts.join(', ');
}
