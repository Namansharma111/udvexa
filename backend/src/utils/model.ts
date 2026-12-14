/** JSON shape shared by every model: `id` instead of `_id`, and no internals. */
const transform = (_doc: unknown, ret: any) => {
  ret.id = String(ret._id);
  delete ret._id;
  delete ret.__v;
  return ret;
};
export const baseOptions = { timestamps: true, toJSON: { transform } } as const;
