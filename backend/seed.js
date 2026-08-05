/**
 * Seeds baseline demo data: one user per role plus a handful of categories.
 * There is no self-service registration endpoint (see CLAUDE.md section 15
 * - only POST /api/auth/login is exposed), so this script is the only way
 * to get login-able accounts into a fresh database. Safe to re-run: it
 * upserts by email/name rather than blindly inserting duplicates.
 */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import connectDB from './src/config/db.js';
import User from './src/models/User.js';
import Category from './src/models/Category.js';
import logger from './src/utils/logger.js';

const DEMO_PASSWORD = 'Password123!';

const USERS = [
  { name: 'Ada Admin', email: 'admin@ticketdesk.local', role: 'Admin' },
  { name: 'Alex Agent', email: 'agent@ticketdesk.local', role: 'Agent' },
  { name: 'Rita Requester', email: 'requester@ticketdesk.local', role: 'Requester' },
];

const CATEGORIES = [
  { name: 'Hardware', defaultPriority: 'Medium' },
  { name: 'Software', defaultPriority: 'Medium' },
  { name: 'Network', defaultPriority: 'High' },
  { name: 'Access Request', defaultPriority: 'Low' },
];

async function seed() {
  await connectDB();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const u of USERS) {
    await User.findOneAndUpdate(
      { email: u.email },
      {
        $set: {
          name: u.name,
          role: u.role,
          passwordHash,
          failedLoginAttempts: 0,
          lockUntil: null,
          refreshTokenHash: null,
        },
      },
      { upsert: true, new: true }
    );
    logger.info(`Seeded user: ${u.email} (${u.role}) / password: ${DEMO_PASSWORD}`);
  }

  for (const c of CATEGORIES) {
    await Category.findOneAndUpdate(
      { name: c.name },
      { $set: { defaultPriority: c.defaultPriority } },
      { upsert: true, new: true }
    );
    logger.info(`Seeded category: ${c.name}`);
  }

  logger.info('Seeding complete.');
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  logger.error(`Seeding failed: ${err.message}`, { stack: err.stack });
  process.exit(1);
});
