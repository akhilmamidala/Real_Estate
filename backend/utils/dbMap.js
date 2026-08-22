// Maps between Postgres snake_case columns and the camelCase + `_id` shape
// the frontend/admin apps expect (matching what Mongoose used to return).
// Only top-level row columns are mapped — jsonb columns (amenities, config,
// metadata, guestInfo, feedback, data) already store camelCase JS objects
// as-is, so their contents pass through untouched.

const toCamel = (str) => str.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
const toSnake = (str) => str.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

export function mapRow(row) {
  if (!row) return row;
  const out = {};
  for (const [key, value] of Object.entries(row)) {
    out[key === 'id' ? '_id' : toCamel(key)] = value;
  }
  return out;
}

export function mapRows(rows) {
  return (rows || []).map(mapRow);
}

export function toSnakeKey(key) {
  return key === '_id' || key === 'id' ? 'id' : toSnake(key);
}

// Converts a camelCase JS object (as controllers build them) into snake_case
// columns for insert/update. Drops undefined values. `_id`/`id` are dropped
// since the row's primary key is never written this way.
export function toRow(obj) {
  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    if (key === '_id' || key === 'id') continue;
    out[toSnake(key)] = value;
  }
  return out;
}
