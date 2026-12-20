import mongoose from 'mongoose';
import { ROLE_VALUES, ROLES } from '../utils/constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // A scrypt hash, never the real password. It is not loaded unless asked for with select('+password').
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLE_VALUES, default: ROLES.USER },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },

    // Account lockout: how many wrong passwords in a row, and until when the account is locked.
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
  },

  {
    timestamps: true,
    toJSON: {
      // Never send the password hash to internal fields to a client, even by accident.
      transform(doc, ret) {
        delete ret.password;
        delete ret.failedLoginAttempts;
        delete ret.lockedUntil;
        delete ret.__v;
        return ret;
      },
    },
  },
);

export default mongoose.model('User', userSchema);
