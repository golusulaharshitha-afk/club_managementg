import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Club, Event, Activity, Membership } from './models.js';

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User, Club, Event, Activity, Membership].map((M) => M.deleteMany({})));
const pw = (p) => bcrypt.hashSync(p, 10);
await User.create({ name: 'Admin', email: 'admin@college.edu', password: pw('admin123'), role: 'admin' });
const coord = await User.create({ name: 'Dr. Meera Rao', email: 'coord@college.edu', password: pw('coord123'), role: 'coordinator' });
const stu = await User.create({ name: 'Arjun Reddy', email: 'student@college.edu', password: pw('student123'), role: 'student', rollNo: '22CS101', department: 'CSE', year: 3 });
const [code, art] = await Club.create([
  { name: 'Code Circle', category: 'Technical', description: 'Weekly coding sessions and hackathons.', foundedYear: 2018, coordinator: coord._id },
  { name: 'Brushstrokes', category: 'Arts', description: 'Painting, sketching and campus murals.', foundedYear: 2020, coordinator: coord._id },
]);
const ev = await Event.create({ title: 'Hack the Campus', club: code._id, date: new Date(Date.now() + 14 * 864e5), venue: 'Seminar Hall', capacity: 120 });
await Activity.create({ title: 'Git & GitHub workshop', club: code._id, event: ev._id, type: 'Workshop', date: new Date(), status: 'completed' });
await Membership.create({ club: code._id, student: stu._id, status: 'approved' });
console.log('Seeded. Login: admin@college.edu / admin123');
process.exit(0);
