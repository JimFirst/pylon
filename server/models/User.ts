import mongoose, { Schema, Document, Model } from 'mongoose';

export type UserRole = 'super_admin' | 'project_admin' | 'member';
export type UserStatus = 'active' | 'inactive';

export interface IUser extends Document {
  username: string;
  password: string;
  role: UserRole;
  name: string;
  email?: string;
  projects: mongoose.Types.ObjectId[];
  status: UserStatus;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['super_admin', 'project_admin', 'member'], default: 'member' },
    name: { type: String, required: true },
    email: { type: String },
    projects: [{ type: Schema.Types.ObjectId, ref: 'Project' }],
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
  },
  {
    collection: 'users'
  }
);

export const User: Model<IUser> = mongoose.model<IUser>('User', userSchema);