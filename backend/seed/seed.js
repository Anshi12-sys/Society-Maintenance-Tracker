import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import connectDB from '../config/db.js';
import User from '../models/User.js';
import Staff from '../models/Staff.js';
import Category from '../models/Category.js';
import Settings from '../models/Settings.js';
import Complaint from '../models/Complaint.js';
import ComplaintHistory from '../models/ComplaintHistory.js';
import Notice from '../models/Notice.js';
import Notification from '../models/Notification.js';
import Feedback from '../models/Feedback.js';
import AuditLog from '../models/AuditLog.js';
import logger from '../utils/logger.js';

// Resolve directory name
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env vars
dotenv.config({ path: path.join(__dirname, '../.env') });

const seedData = async () => {
  try {
    await connectDB();

    // Clear existing collections
    logger.info('Clearing database collections...');
    await User.deleteMany();
    await Staff.deleteMany();
    await Category.deleteMany();
    await Settings.deleteMany();
    await Complaint.deleteMany();
    await ComplaintHistory.deleteMany();
    await Notice.deleteMany();
    await Notification.deleteMany();
    await Feedback.deleteMany();
    await AuditLog.deleteMany();

    logger.info('Database cleared. Starting seed process...');

    // 1. Seed Settings
    logger.info('Seeding default Settings...');
    const settings = await Settings.create([
      { key: 'societyName', value: 'Antigravity Heights Co-Op Housing' },
      { key: 'autoEscalationDays', value: 3 },
      { key: 'allowResidentRegistrations', value: true },
      { key: 'contactNumber', value: '+1 (555) 123-4567' },
    ]);
    logger.info(`Seeded ${settings.length} system settings.`);

    // 2. Seed Categories
    logger.info('Seeding complaint Categories...');
    const categories = await Category.create([
      { name: 'Plumbing', description: 'Leaking pipes, tap repairs, clogged drains', slaHours: 24 },
      { name: 'Electrical', description: 'Power cuts, fuse replacements, wiring issues, streetlights', slaHours: 12 },
      { name: 'HVAC/Air Conditioning', description: 'Central cooling breakdowns, thermostat calibrations', slaHours: 24 },
      { name: 'Security', description: 'Gate access problems, CCTV malfunctions, patrolling requests', slaHours: 4 },
      { name: 'Carpentry & Repairs', description: 'Broken doors, lock replacements, window pane issues', slaHours: 48 },
    ]);
    logger.info(`Seeded ${categories.length} categories.`);

    const plumbingCat = categories.find((c) => c.name === 'Plumbing');
    const electricalCat = categories.find((c) => c.name === 'Electrical');
    const hvacCat = categories.find((c) => c.name === 'HVAC/Air Conditioning');
    const securityCat = categories.find((c) => c.name === 'Security');
    const carpentryCat = categories.find((c) => c.name === 'Carpentry & Repairs');

    // 3. Seed Admins
    logger.info('Seeding Admins...');
    const admins = await User.create([
      {
        name: 'Super Admin',
        email: 'admin@society.com',
        password: 'Admin@123',
        role: 'admin',
        phone: '+1 (555) 999-0001',
        isEmailVerified: true,
        status: 'active',
      },
      {
        name: 'Operations Manager',
        email: 'admin2@society.com',
        password: 'Admin@123',
        role: 'admin',
        phone: '+1 (555) 999-0002',
        isEmailVerified: true,
        status: 'active',
      },
    ]);
    logger.info(`Seeded ${admins.length} administrators.`);

    // 4. Seed Residents
    logger.info('Seeding Residents...');
    const residents = await User.create([
      {
        name: 'John Doe',
        email: 'john@gmail.com',
        password: 'Resident@123',
        role: 'resident',
        phone: '+1 (555) 111-2222',
        flatNumber: 'A-101',
        isEmailVerified: true,
        status: 'active',
      },
      {
        name: 'Alice Smith',
        email: 'alice@gmail.com',
        password: 'Resident@123',
        role: 'resident',
        phone: '+1 (555) 333-4444',
        flatNumber: 'B-304',
        isEmailVerified: true,
        status: 'active',
      },
      {
        name: 'Bob Jones',
        email: 'bob@gmail.com',
        password: 'Resident@123',
        role: 'resident',
        phone: '+1 (555) 555-6666',
        flatNumber: 'C-502',
        isEmailVerified: false,
        status: 'active',
      },
    ]);
    logger.info(`Seeded ${residents.length} residents.`);

    // 5. Seed Staff
    logger.info('Seeding Staff Users & profiles...');
    const staffUsers = await User.create([
      {
        name: 'Plumber Joe',
        email: 'plumber@society.com',
        password: 'Staff@123',
        role: 'staff',
        phone: '+1 (555) 222-3333',
        isEmailVerified: true,
        status: 'active',
      },
      {
        name: 'Sparky Pete',
        email: 'sparky@society.com',
        password: 'Staff@123',
        role: 'staff',
        phone: '+1 (555) 444-5555',
        isEmailVerified: true,
        status: 'active',
      },
      {
        name: 'AC tech Sam',
        email: 'hvac@society.com',
        password: 'Staff@123',
        role: 'staff',
        phone: '+1 (555) 666-7777',
        isEmailVerified: true,
        status: 'active',
      },
      {
        name: 'Guard Gary',
        email: 'security@society.com',
        password: 'Staff@123',
        role: 'staff',
        phone: '+1 (555) 888-9999',
        isEmailVerified: true,
        status: 'active',
      },
      {
        name: 'Carpenter Carl',
        email: 'carpenter@society.com',
        password: 'Staff@123',
        role: 'staff',
        phone: '+1 (555) 777-8888',
        isEmailVerified: true,
        status: 'active',
      },
    ]);

    // Create corresponding Staff entries
    const staffProfiles = await Staff.create([
      {
        user: staffUsers[0]._id,
        specialtyCategory: plumbingCat._id,
        availability: true,
        rating: 4.8,
        completedTasksCount: 12,
      },
      {
        user: staffUsers[1]._id,
        specialtyCategory: electricalCat._id,
        availability: true,
        rating: 4.5,
        completedTasksCount: 8,
      },
      {
        user: staffUsers[2]._id,
        specialtyCategory: hvacCat._id,
        availability: true,
        rating: 4.9,
        completedTasksCount: 15,
      },
      {
        user: staffUsers[3]._id,
        specialtyCategory: securityCat._id,
        availability: true,
        rating: 4.2,
        completedTasksCount: 22,
      },
      {
        user: staffUsers[4]._id,
        specialtyCategory: carpentryCat._id,
        availability: true,
        rating: 4.7,
        completedTasksCount: 5,
      },
    ]);
    logger.info(`Seeded ${staffProfiles.length} staff specialty profiles.`);

    // 6. Seed Sample Notices
    logger.info('Seeding initial Notices...');
    const notices = await Notice.create([
      {
        title: 'Annual Society General Body Meeting (AGM)',
        content: 'Dear Residents, the Annual General Body Meeting is scheduled for July 15th, 2026 at 10:00 AM in the clubhouse. Attendance is highly requested to discuss budget plans and security updates.',
        author: admins[0]._id,
        isPinned: true,
        expiryDate: new Date('2026-07-20'),
        likes: [residents[0]._id, residents[1]._id],
        comments: [
          {
            user: residents[0]._id,
            text: 'I will definitely attend. Thanks for the heads up!',
            timestamp: new Date(),
          },
        ],
      },
      {
        title: 'Scheduled Water Supply Interruption',
        content: 'There will be a scheduled water tank cleaning on Friday, July 3rd, 2026 from 9:00 AM to 1:00 PM. Please store enough water in advance to avoid inconvenience.',
        author: admins[1]._id,
        isPinned: false,
        expiryDate: new Date('2026-07-04'),
        likes: [residents[1]._id],
        comments: [],
      },
    ]);
    logger.info(`Seeded ${notices.length} notices.`);

    // 7. Seed Sample Complaints
    logger.info('Seeding initial Complaints...');
    const complaints = await Complaint.create([
      {
        title: 'Water leaking under kitchen sink',
        description: 'The pipes underneath my kitchen basin have started leaking heavily. Water is flooding the cabinet.',
        resident: residents[0]._id,
        category: plumbingCat._id,
        priority: 'high',
        status: 'open',
        slaExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        escalated: false,
      },
      {
        title: 'Hall lights flickering and power sockets dead',
        description: 'The tube lights in my living room are constantly flickering and two power outlets on the east wall are not working at all.',
        resident: residents[1]._id,
        category: electricalCat._id,
        priority: 'medium',
        status: 'assigned',
        assignedStaff: staffUsers[1]._id,
        slaExpiry: new Date(Date.now() + 12 * 60 * 60 * 1000), // 12 hours
        escalated: false,
      },
    ]);

    // Create history for seeded complaints
    await ComplaintHistory.create([
      {
        complaint: complaints[0]._id,
        previousStatus: 'created',
        newStatus: 'open',
        updatedBy: residents[0]._id,
        remarks: 'Complaint raised by resident.',
        ipAddress: '127.0.0.1',
      },
      {
        complaint: complaints[1]._id,
        previousStatus: 'created',
        newStatus: 'open',
        updatedBy: residents[1]._id,
        remarks: 'Complaint raised by resident.',
        ipAddress: '127.0.0.1',
      },
      {
        complaint: complaints[1]._id,
        previousStatus: 'open',
        newStatus: 'assigned',
        updatedBy: admins[0]._id,
        remarks: `Assigned to ${staffUsers[1].name} for repairs.`,
        ipAddress: '127.0.0.1',
      },
    ]);
    logger.info(`Seeded ${complaints.length} complaints and history records.`);

    logger.info('Database seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    logger.error(`Seeding failed: ${error.message}`);
    process.exit(1);
  }
};

seedData();
