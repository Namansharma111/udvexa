import { Schema, model, type Model } from 'mongoose';
import { baseOptions } from '../../utils/model';

/** One form filled on the website, whatever the form was. Shown on the admin "Forms filled" page. */
const schema = new Schema({
  /** Short web-style name of the form, such as "contact" or "free-demo". New names appear in the admin page by themselves. */
  form: { type: String, required: true, index: true },
  title: { type: String, required: true },
  page: { type: String, default: '' },
  fields: { type: [{ label: String, value: String, _id: false }], default: [] },
  name: { type: String, default: '' },
  mobile: { type: String, default: '' },
  email: { type: String, default: '' },
  isRead: { type: Boolean, default: false },
  /** The enquiry made from the same answers, if any. */
  enquiry: { type: Schema.Types.ObjectId, ref: 'Enquiry', default: null },
  user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
}, baseOptions);
schema.index({ form: 1, createdAt: -1 });
schema.index({ enquiry: 1 }, { unique: true, partialFilterExpression: { enquiry: { $type: 'objectId' } } });

export const FormSubmission = model('FormSubmission', schema) as unknown as Model<any>;
