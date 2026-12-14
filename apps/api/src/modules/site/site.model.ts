import { Schema, model, type Model } from 'mongoose';

/** Editable website text, kept as one document. Its shape is enforced by siteContentSchema. */
export const SiteContent = model('SiteContent', new Schema({
  key: { type: String, default: 'site', unique: true },
  content: { type: Schema.Types.Mixed, required: true },
}, { timestamps: true })) as unknown as Model<any>;
