import { Schema, model, type Model } from 'mongoose';
import { CURRENT_CLASSES, ENQUIRY_STATUSES, ENQUIRY_TYPES, LEARNING_MODES } from '@udvexa/shared';
import { baseOptions } from '../../utils/model';

const schema = new Schema({
  type: { type: String, enum: ENQUIRY_TYPES, default: 'enquiry' },
  studentName: { type: String, required: true },
  parentName: { type: String, default: '' },
  mobile: { type: String, required: true },
  email: { type: String, default: '' },
  // A callback request asks only for a name, number and course.
  currentClass: { type: String, enum: CURRENT_CLASSES, required(this: any) { return this.type !== 'callback'; } },
  interestedCourse: { type: String, required: true },
  preferredMode: { type: String, enum: LEARNING_MODES, required(this: any) { return this.type !== 'callback'; } },
  message: { type: String, default: '' },
  status: { type: String, enum: ENQUIRY_STATUSES, default: 'new' },
  notes: { type: String, default: '' },
  user: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
}, baseOptions);
schema.index({ status: 1, createdAt: -1 });

export const Enquiry = model('Enquiry', schema) as unknown as Model<any>;
