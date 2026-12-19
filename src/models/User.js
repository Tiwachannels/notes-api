import mongoose from 'mongoose';
import { ROLE_VALUES, ROLES } from '../utils/constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // A bcrypt hash, never the real password. It is not loaded unless asked for with select('+password').
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLE_VALUES, default: ROLES.USER },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
  },

  {
    timestamps: true,
    toJSON: {
      // Never send the password hash to internal fields to a client, even by accident.
      transform(doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  },
);

export default mongoose.model('User', userSchema);
