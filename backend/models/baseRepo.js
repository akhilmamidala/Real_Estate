import supabase from '../config/supabase.js';
import { mapRow, mapRows, toRow, toSnakeKey } from '../utils/dbMap.js';

// A small Mongoose-shaped query layer over Postgrest (@supabase/supabase-js),
// so controller call sites (`Model.find({...}).sort(...).limit(n)`,
// `Model.updateMany(filters, updates)`, etc.) stay close to how they read
// before the migration. Filter/update object keys stay camelCase — this
// module translates to/from the table's snake_case columns.
//
// Supported filter value shapes (mirrors the Mongo operators this codebase
// actually used):
//   plain value        -> eq
//   { $ne: v }         -> neq (v === null -> not null)
//   { $gt: v }         -> gt
//   { $gte: v }        -> gte
//   { $lt: v }         -> lt
//   { $lte: v }        -> lte
//   { $in: [...] }     -> in
//   { $exists: bool }  -> is null / not null
//   { $regex: v }      -> ilike '%v%'
// Top-level `$or: [ {key: value|op}, ... ]` -> PostgREST `.or(...)`, each
// array entry is a single-key condition (that's all this codebase needs).

function conditionClause(key, val) {
  const col = toSnakeKey(key);
  if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
    if ('$regex' in val) return `${col}.ilike.%${val.$regex}%`;
    if ('$ne' in val) return val.$ne === null ? `${col}.not.is.null` : `${col}.neq.${val.$ne}`;
    if ('$exists' in val) return val.$exists ? `${col}.not.is.null` : `${col}.is.null`;
    if ('$gt' in val) return `${col}.gt.${val.$gt instanceof Date ? val.$gt.toISOString() : val.$gt}`;
    if ('$gte' in val) return `${col}.gte.${val.$gte instanceof Date ? val.$gte.toISOString() : val.$gte}`;
    if ('$lt' in val) return `${col}.lt.${val.$lt instanceof Date ? val.$lt.toISOString() : val.$lt}`;
    if ('$lte' in val) return `${col}.lte.${val.$lte instanceof Date ? val.$lte.toISOString() : val.$lte}`;
  }
  return `${col}.eq.${val}`;
}

function applyFilters(query, filters = {}) {
  for (const [key, val] of Object.entries(filters)) {
    if (key === '$or') {
      query = query.or(val.map((cond) => {
        const [k, v] = Object.entries(cond)[0];
        return conditionClause(k, v);
      }).join(','));
      continue;
    }

    const col = toSnakeKey(key);
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      if ('$ne' in val) query = val.$ne === null ? query.not(col, 'is', null) : query.neq(col, val.$ne);
      else if ('$gt' in val) query = query.gt(col, val.$gt instanceof Date ? val.$gt.toISOString() : val.$gt);
      else if ('$gte' in val) query = query.gte(col, val.$gte instanceof Date ? val.$gte.toISOString() : val.$gte);
      else if ('$lt' in val) query = query.lt(col, val.$lt instanceof Date ? val.$lt.toISOString() : val.$lt);
      else if ('$lte' in val) query = query.lte(col, val.$lte instanceof Date ? val.$lte.toISOString() : val.$lte);
      else if ('$in' in val) query = query.in(col, val.$in);
      else if ('$exists' in val) query = val.$exists ? query.not(col, 'is', null) : query.is(col, null);
      else if ('$regex' in val) query = query.ilike(col, `%${val.$regex}%`);
      else query = query.eq(col, val);
    } else if (val === null) {
      query = query.is(col, null);
    } else {
      query = query.eq(col, val);
    }
  }
  return query;
}

function applySort(query, sort) {
  if (!sort) return query;

  // Normalise to a list of [field, dir] pairs — supports a single tuple
  // (['date', 1]), a list of tuples ([['date', 1], ['time', 1]]), or a
  // Mongoose-style object ({ date: 1, time: 1 }, applied in key order).
  let pairs;
  if (Array.isArray(sort)) {
    pairs = Array.isArray(sort[0]) ? sort : [sort];
  } else {
    pairs = Object.entries(sort);
  }

  for (const [field, dir] of pairs) {
    const ascending = !(dir === -1 || dir === 'desc');
    query = query.order(toSnakeKey(field), { ascending });
  }
  return query;
}

export function createRepo(table) {
  return {
    table,

    async find(filters = {}, { sort, limit, offset, select = '*' } = {}) {
      let q = supabase.from(table).select(select);
      q = applyFilters(q, filters);
      q = applySort(q, sort);
      if (typeof offset === 'number') {
        q = q.range(offset, offset + (limit ?? 1000) - 1);
      } else if (typeof limit === 'number') {
        q = q.limit(limit);
      }
      const { data, error } = await q;
      if (error) throw error;
      return mapRows(data);
    },

    async findOne(filters = {}, opts = {}) {
      const rows = await this.find(filters, { ...opts, limit: 1 });
      return rows[0] || null;
    },

    async findById(id, { select = '*' } = {}) {
      if (!id) return null;
      const { data, error } = await supabase.from(table).select(select).eq('id', id).maybeSingle();
      if (error) throw error;
      return mapRow(data);
    },

    async create(data) {
      const isArray = Array.isArray(data);
      const row = isArray ? data.map(toRow) : toRow(data);
      const { data: inserted, error } = await supabase.from(table).insert(row).select();
      if (error) throw error;
      return isArray ? mapRows(inserted) : mapRow(inserted[0]);
    },

    async updateById(id, updates) {
      const { data, error } = await supabase.from(table).update(toRow(updates)).eq('id', id).select();
      if (error) throw error;
      return data?.[0] ? mapRow(data[0]) : null;
    },

    async updateMany(filters, updates) {
      let q = supabase.from(table).update(toRow(updates));
      q = applyFilters(q, filters);
      const { data, error } = await q.select();
      if (error) throw error;
      return { modifiedCount: (data || []).length, rows: mapRows(data) };
    },

    async deleteById(id) {
      const { data, error } = await supabase.from(table).delete().eq('id', id).select();
      if (error) throw error;
      return data?.[0] ? mapRow(data[0]) : null;
    },

    async deleteMany(filters = {}) {
      let q = supabase.from(table).delete();
      q = applyFilters(q, filters);
      const { data, error } = await q.select();
      if (error) throw error;
      return { deletedCount: (data || []).length };
    },

    // Simple upsert for plain equality filters (e.g. { cacheKey: key }).
    // Not a general Mongo findOneAndUpdate replacement — only used where the
    // filter is exactly the set of fields to merge into a fresh insert.
    async upsert(filters, data) {
      const existing = await this.findOne(filters);
      if (existing) return this.updateById(existing._id, data);
      return this.create({ ...filters, ...data });
    },

    async count(filters = {}) {
      let q = supabase.from(table).select('*', { count: 'exact', head: true });
      q = applyFilters(q, filters);
      const { count, error } = await q;
      if (error) throw error;
      return count || 0;
    },
  };
}
