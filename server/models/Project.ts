import mongoose, { Schema, Document, Model } from 'mongoose';

export type ProjectStatus = 'active' | 'inactive';
export type MemberRole = 'admin' | 'member';

export interface IProjectMember {
  user: mongoose.Types.ObjectId;
  role: MemberRole;
}

export interface IProject extends Document {
  name: string;
  description?: string;
  appId: string;
  appSecret: string;
  members: IProjectMember[];
  status: ProjectStatus;
  config: Record<string, unknown>;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const projectMemberSchema = new Schema<IProjectMember>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['admin', 'member'], default: 'member' }
});

const projectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true },
    description: { type: String },
    appId: { type: String, required: true, unique: true },
    appSecret: { type: String, required: true },
    members: [projectMemberSchema],
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    config: { type: Schema.Types.Mixed, default: {} },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
  },
  {
    collection: 'projects'
  }
);

export const Project: Model<IProject> = mongoose.model<IProject>('Project', projectSchema);