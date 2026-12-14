import { Schema, model, type HydratedDocument, type Model, type Types } from 'mongoose';
import { ROLES, type Role } from '@udvexa/shared';

export interface UserFields {
  name: string; email: string; mobile: string; passwordHash: string; role: Role; currentClass: string;
  isActive: boolean; lastLoginAt: Date | null; courses: Types.ObjectId[]; rollNumber?: string; weeklyGoal?: number; resetTokenHash?: string; resetExpiresAt?: Date;
}
export type UserDoc = HydratedDocument<UserFields>;

const schema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  mobile: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ROLES, default: 'student', index: true },
  currentClass: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  courses: { type: [{ type: Schema.Types.ObjectId, ref: 'Course' }], default: [] },
  rollNumber: { type: String, unique: true, sparse: true },
  weeklyGoal: { type: Number, default: 5 },
  lastLoginAt: { type: Date, default: null },
  resetTokenHash: { type: String, select: false },
  resetExpiresAt: { type: Date, select: false },
}, {
  timestamps: true,
  toJSON: {
    // Last line of defence: credentials can never be serialised into a response.
    transform: (_doc: unknown, ret: any) => {
      ret.id = String(ret._id);
      for (const key of ['_id', '__v', 'passwordHash', 'resetTokenHash', 'resetExpiresAt']) delete ret[key];
      return ret;
    },
  },
});

/** Running numbers, for roll numbers. */
const Counter = model('Counter', new Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false })) as unknown as Model<{ _id: string; seq: number }>;
/** UDX, the year joined, and a running number: UDX2600042. */
export async function nextRollNumber(date = new Date()) {
  const c = await Counter.findOneAndUpdate({ _id: 'rollNumber' }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return `UDX${String(date.getFullYear()).slice(2)}${String(c!.seq).padStart(5, '0')}`;
}
schema.pre('save', async function () {
  const doc = this as unknown as UserDoc;
  if (doc.role === 'student' && !doc.rollNumber) doc.rollNumber = await nextRollNumber(doc.get('createdAt') ?? new Date());
});

export const User = model('User', schema) as unknown as Model<UserFields>;
