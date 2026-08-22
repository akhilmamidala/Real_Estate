import bcrypt from 'bcryptjs';
import { createRepo } from './baseRepo.js';

const userModel = createRepo('users');

const adminsRepo = createRepo('admins');

// Admin gets a pre-save-hook equivalent: hash `password` on create/update
// whenever it's present in the payload (Postgres has no Mongoose hooks).
export const Admin = {
  ...adminsRepo,
  async create(data) {
    const payload = { ...data };
    if (payload.password) payload.password = await bcrypt.hash(payload.password, 12);
    return adminsRepo.create(payload);
  },
  async updateById(id, updates) {
    const payload = { ...updates };
    if (payload.password) payload.password = await bcrypt.hash(payload.password, 12);
    return adminsRepo.updateById(id, payload);
  },
};

export default userModel;
