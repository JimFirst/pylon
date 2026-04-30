import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';

async function init(): Promise<void> {
  await mongoose.connect('mongodb://localhost:27017/pylon');
  
  const admin = await User.findOne({ username: 'admin' });
  if (!admin) {
    const hashedPassword = await bcrypt.hash('123456', 10);
    const user = new User({
      username: 'admin',
      password: hashedPassword,
      name: '超级管理员',
      email: 'admin@pylon.com',
      role: 'super_admin',
      status: 'active'
    });
    await user.save();
    console.log('超级管理员账号创建成功: admin/123456');
  } else {
    console.log('超级管理员账号已存在');
  }
  
  process.exit(0);
}

init().catch(console.error);