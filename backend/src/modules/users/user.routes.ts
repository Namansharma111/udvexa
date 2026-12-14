import { Router } from 'express';
import { isValidObjectId } from 'mongoose';
import { adminCreateUserSchema, adminUpdateUserSchema } from '@udvexa/shared';
import { validate } from '../../middleware/validate';
import { listResource, type Resource } from '../../utils/crud';
import { AppError, created, notFound, ok } from '../../utils/http';
import { Session } from '../auth/session.model';
import { hashPassword } from '../auth/auth.service';
import { User } from './user.model';

const resource: Resource = {
  name: 'User', model: User as any, schema: adminUpdateUserSchema,
  search: ['name', 'email', 'mobile', 'rollNumber'], filters: ['role', 'isActive'], sort: { createdAt: -1 },
};

export const adminUserRoutes = Router();

const load = async (id: string) => {
  const user = isValidObjectId(id) ? await User.findById(id) : null;
  if (!user) throw notFound('User');
  return user;
};

adminUserRoutes.get('/', (req, res) => listResource(resource, req, res));
adminUserRoutes.get('/:id', async (req, res) => ok(res, await load(String(req.params.id))));

adminUserRoutes.post('/', validate(adminCreateUserSchema), async (req, res) => {
  const { password, ...rest } = req.body;
  const user = await User.create({ ...rest, passwordHash: await hashPassword(password) });
  created(res, user, 'User added.');
});

adminUserRoutes.put('/:id', validate(adminUpdateUserSchema), async (req, res) => {
  const user = await load(String(req.params.id));
  if (user.id === req.user!.id && (req.body.role !== 'admin' || !req.body.isActive)) {
    throw new AppError(400, 'OWN_ACCOUNT', 'You cannot remove your own admin access.');
  }
  const { rollNumber, ...rest } = req.body;
  user.set(rest);
  if (rollNumber) user.rollNumber = rollNumber.toUpperCase();
  await user.save();
  if (!user.isActive) await Session.deleteMany({ user: user._id });
  ok(res, user, 'User saved.');
});

adminUserRoutes.delete('/:id', async (req, res) => {
  const user = await load(String(req.params.id));
  if (user.id === req.user!.id) throw new AppError(400, 'OWN_ACCOUNT', 'You cannot delete your own account.');
  await Session.deleteMany({ user: user._id });
  await user.deleteOne();
  ok(res, null, 'User deleted.');
});
