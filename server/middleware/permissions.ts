import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { Project } from '../models/Project';

export async function requireSuperAdmin(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  if (req.user?.role !== 'super_admin') {
    res.status(403).json({ message: '权限不足' });
    return;
  }
  next();
}

export async function requireProjectAdmin(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const projectId = req.params.id;
  
  if (!projectId) {
    res.status(400).json({ message: '项目ID不能为空' });
    return;
  }

  const project = await Project.findById(projectId);
  
  if (!project) {
    res.status(404).json({ message: '项目不存在' });
    return;
  }

  const isAdmin = project.members.some(
    member => member.user.toString() === req.user?._id.toString() && member.role === 'admin'
  );

  if (!isAdmin && req.user?.role !== 'super_admin') {
    res.status(403).json({ message: '权限不足' });
    return;
  }

  next();
}

export async function requireProjectAccess(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const projectId = req.params.id;
  
  if (!projectId) {
    res.status(400).json({ message: '项目ID不能为空' });
    return;
  }

  const project = await Project.findById(projectId);
  
  if (!project) {
    res.status(404).json({ message: '项目不存在' });
    return;
  }

  const hasAccess = project.members.some(
    member => member.user.toString() === req.user?._id.toString()
  );

  if (!hasAccess && req.user?.role !== 'super_admin') {
    res.status(403).json({ message: '无权限访问' });
    return;
  }

  next();
}