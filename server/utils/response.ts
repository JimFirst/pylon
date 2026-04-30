import { Response } from 'express';
export interface ApiResponse<T = unknown> {
  code: number;
  data: T;
  message: string;
}
export function success<T>(res: Response, data: T, message = '操作成功'): void {
  res.json({ code: 0, data, message });
}
export function created<T>(res: Response, data: T, message = '创建成功'): void {
  res.status(201).json({ code: 0, data, message });
}
export function error(res: Response, message: string, code = 1, statusCode = 400): void {
  res.status(statusCode).json({ code, data: null, message });
}
export function notFound(res: Response, message = '资源不存在'): void {
  error(res, message, 1, 404);
}
export function unauthorized(res: Response, message = '未授权'): void {
  error(res, message, 1, 401);
}
export function forbidden(res: Response, message = '权限不足'): void {
  error(res, message, 1, 403);
}
export function serverError(res: Response, message = '服务器错误'): void {
  error(res, message, 1, 500);
}