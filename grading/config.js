/**
 * Grading configuration: ports/URLs for the student-start build, the
 * shared secret used to authenticate against the Progress Tracker's
 * POST /api/verify, and the student's registration number.
 *
 * The registration number is asked for once (CLI prompt) and cached in a
 * gitignored local file so re-running `npm run self-check` never asks
 * again. Everything else has a sane default matching this branch's ports
 * (see TicketDesk_Student_TODO_Worksheet.md) but can be overridden via
 * environment variables without editing this file.
 */
import fs from 'fs';
import path from 'path';
import readline from 'readline/promises';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const STUDENT_FILE = path.join(__dirname, '.student.json');

const BACKEND_PORT = parseInt(process.env.GRADING_BACKEND_PORT, 10) || 6050;
const FRONTEND_PORT = parseInt(process.env.GRADING_FRONTEND_PORT, 10) || 5174;
const BACKEND_URL = process.env.GRADING_BACKEND_URL || `http://localhost:${BACKEND_PORT}`;
const FRONTEND_URL = process.env.GRADING_FRONTEND_URL || `http://localhost:${FRONTEND_PORT}`;
const API_BASE_URL = `${BACKEND_URL}/api`;
const PROGRESS_TRACKER_URL = process.env.GRADING_PROGRESS_TRACKER_URL || 'https://ticketdesk-progress-tracker.onrender.com';

/**
 * Shared secret required by the Progress Tracker's POST /api/verify (see
 * ticketdesk-progress-tracker/src/gradingAuth.js). Baked in here so the
 * whole class works out of the box; the trainer can override it (and the
 * matching value in the Progress Tracker's environment) if they'd rather
 * hand out their own key. As documented in both READMEs, this is a
 * deterrent for a training workshop, not a tamper-proof exam-security
 * mechanism - see the honesty note in
 * TicketDesk_Automated_Grading_Build_Prompt.md.
 */
const GRADING_KEY = process.env.GRADING_KEY || 'tdsk-grading-8f3ac1e9b7d24f0a91c6e5b2d7a1f4c8';

const DEMO_PASSWORD = 'Password123!';
const SEEDED_USERS = {
  Admin: { email: 'admin@ticketdesk.local', password: DEMO_PASSWORD },
  Agent: { email: 'agent@ticketdesk.local', password: DEMO_PASSWORD },
  Requester: { email: 'requester@ticketdesk.local', password: DEMO_PASSWORD },
};

function readStudentFile() {
  try {
    const raw = fs.readFileSync(STUDENT_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeStudentFile(data) {
  fs.writeFileSync(STUDENT_FILE, JSON.stringify(data, null, 2));
}

async function promptForRegistrationNumber() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    let answer = '';
    while (!answer.trim()) {
      // eslint-disable-next-line no-await-in-loop
      answer = await rl.question('Enter your registration number (saved locally, asked once): ');
      if (!answer.trim()) {
        console.log('Registration number cannot be blank.');
      }
    }
    return answer.trim();
  } finally {
    rl.close();
  }
}

/** Loads the cached registration number, or prompts once and caches it. */
async function getRegistrationNumber() {
  const existing = readStudentFile();
  if (existing?.registrationNumber) {
    return existing.registrationNumber;
  }

  const registrationNumber = await promptForRegistrationNumber();
  writeStudentFile({ registrationNumber });
  return registrationNumber;
}

export {
  BACKEND_PORT,
  FRONTEND_PORT,
  BACKEND_URL,
  FRONTEND_URL,
  API_BASE_URL,
  PROGRESS_TRACKER_URL,
  GRADING_KEY,
  SEEDED_USERS,
  getRegistrationNumber,
};
