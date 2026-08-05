import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = ['Admin', 'Agent', 'Requester'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email address'],
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, default: 'Requester' },

    // Hash of the most recently issued refresh token (never the raw token).
    // Rotated on every refresh; cleared on logout. Lets us revoke a refresh
    // token server-side instead of trusting it blindly until expiry.
    refreshTokenHash: { type: String, select: false, default: null },

    // Account-lockout bookkeeping, independent of the IP-based rate limiter
    // on POST /api/auth/login. A shared IP (office NAT) shouldn't lock out
    // every user behind it, and a distributed brute force spread across
    // many IPs shouldn't get unlimited guesses against one account - hence
    // both defenses exist side by side.
    failedLoginAttempts: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, default: null, select: false },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.passwordHash);
};

userSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockUntil && this.lockUntil > new Date());
};

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
  };
};

export default mongoose.model('User', userSchema);
