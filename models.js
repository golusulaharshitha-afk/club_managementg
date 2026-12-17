import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (m, required = true) => ({ type: Schema.Types.ObjectId, ref: m, required });
const opts = { timestamps: true };

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'coordinator', 'student'], default: 'student' },
  rollNo: String, department: String, year: Number,
}, opts));

export const Club = model('Club', new Schema({
  name: { type: String, required: true, unique: true },
  category: String, description: String, foundedYear: Number,
  coordinator: ref('User', false),
}, opts));

const membership = new Schema({
  club: ref('Club'), student: ref('User'),
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
}, opts);
membership.index({ club: 1, student: 1 }, { unique: true });
export const Membership = model('Membership', membership);

export const Event = model('Event', new Schema({
  title: { type: String, required: true }, description: String,
  club: ref('Club'), date: { type: Date, required: true }, venue: String, capacity: Number,
}, opts));

export const Activity = model('Activity', new Schema({
  title: { type: String, required: true }, description: String,
  club: ref('Club'), event: ref('Event', false),
  type: { type: String, enum: ['Workshop', 'Meeting', 'Competition', 'Outreach', 'Other'], default: 'Other' },
  date: Date, status: { type: String, enum: ['planned', 'completed'], default: 'planned' },
}, opts));
