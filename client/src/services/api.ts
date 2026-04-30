import axios, { AxiosInstance, AxiosResponse, AxiosError } from 'axios';
import { getToken } from '../utils/auth';

export interface ApiResponse<T = unknown> {
  code: number;
  data: T;
  message: string;
}

export class ApiError extends Error {
  code: number;

  constructor(code: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

interface ListParams {
  projectId?: string;
  appId?: string;
  eventType?: string;
  eventName?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

interface LoginData {
  username: string;
  password: string;
}

interface UserData {
  username: string;
  password: string;
  name: string;
  email?: string;
  role?: string;
}

interface ProjectData {
  name: string;
  description?: string;
}

interface EventData {
  projectId: string;
  appId: string;
  eventType: string;
  eventName?: string;
  pageUrl?: string;
  properties?: Record<string, unknown>;
}

const api: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  <T>(response: AxiosResponse<ApiResponse<T>>) => {
    const { code, data } = response.data;

    if (code !== 0) {
      throw new ApiError(code, response.data.message);
    }

    return data;
  },
  (error: AxiosError<ApiResponse>) => {
    if (error.response && error.response.data) {
      const { code, message } = error.response.data;

      if (code !== 0) {
        throw new ApiError(code, message);
      }
    }

    throw error;
  }
);

export const authAPI = {
  login: (data: LoginData) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  refresh: () => api.post('/auth/refresh'),
};

export const usersAPI = {
  list: () => api.get('/users'),
  get: (id: string) => api.get(`/users/${id}`),
  create: (data: UserData) => api.post('/users', data),
  update: (id: string, data: Partial<UserData>) => api.put(`/users/${id}`, data),
  delete: (id: string) => api.delete(`/users/${id}`),
};

export const projectsAPI = {
  list: () => api.get('/projects'),
  get: (id: string) => api.get(`/projects/${id}`),
  create: (data: ProjectData) => api.post('/projects', data),
  update: (id: string, data: Partial<ProjectData>) => api.put(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
  getMembers: (id: string) => api.get(`/projects/${id}/members`),
  addMember: (id: string, data: { userId: string; role?: string }) =>
    api.post(`/projects/${id}/members`, data),
  removeMember: (projectId: string, userId: string) =>
    api.delete(`/projects/${projectId}/members/${userId}`),
  getStats: (id: string) =>
    api.get<{ totalEvents: number; todayEvents: number; userCount: number }>(
      `/projects/${id}/stats`
    ),
};

export const eventsAPI = {
  list: (params?: ListParams) => api.get('/events', { params }),
  trend: (params?: { projectId?: string; days?: number }) => api.get('/events/trend', { params }),
  export: (params?: ListParams): Promise<AxiosResponse> => api.get('/events/export', { params }),
};

export const trackAPI = {
  post: (data: EventData) => api.post('/track', data),
  get: (params: EventData) => api.get('/track', { params }),
};
