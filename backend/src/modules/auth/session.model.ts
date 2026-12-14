import { Schema, model, type Model, type Types } from 'mongoose';

interface SessionFields { user: Types.ObjectId; tokenHash: string; family: string; replacedAt: Date | null; expiresAt: Date }

/** One row per issued refresh token. Only a hash is stored. */
const schema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  family: { type: String, required: true, index: true },
  replacedAt: { type: Date, default: null },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { timestamps: true });

export const Session = model('Session', schema) as unknown as Model<SessionFields>;
