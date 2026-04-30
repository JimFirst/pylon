import { useState, useEffect } from 'react';
import { Card, Button, Modal, Form, Input, Select, Table, message, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined } from '@ant-design/icons';
import { projectsAPI, usersAPI } from '../services/api';
import { isSuperAdmin } from '../utils/auth';

interface ProjectStats {
  totalEvents: number;
  todayEvents: number;
  userCount: number;
}

interface Project {
  _id: string;
  name: string;
  appId: string;
  description?: string;
  status: string;
  members: Array<{ user: { _id: string; username: string; name: string }; role: string }>;
  stats?: ProjectStats;
}

interface User {
  _id: string;
  username: string;
  name: string;
}

interface FormValues {
  name: string;
  description?: string;
}

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editData, setEditData] = useState<Project | null>(null);
  const [membersModalVisible, setMembersModalVisible] = useState(false);
  const [currentProjectMembers, setCurrentProjectMembers] = useState<Project['members']>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string>('');

  useEffect(() => {
    fetchProjects();
    if (isSuperAdmin()) {
      fetchUsers();
    }
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await projectsAPI.list();
      const projectsWithStats = await Promise.all(
        res.map(async (project: Project) => {
          try {
            const stats = await projectsAPI.getStats(project._id);
            return { ...project, stats };
          } catch {
            return { ...project, stats: undefined };
          }
        })
      );
      setProjects(projectsWithStats);
    } catch (error) {
      message.error('获取项目列表失败');
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await usersAPI.list();
      setUsers(res);
    } catch (error) {
      message.error('获取用户列表失败');
    }
  };

  const handleAdd = () => {
    setEditData(null);
    setModalVisible(true);
  };

  const handleEdit = (project: Project) => {
    setEditData(project);
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await projectsAPI.delete(id);
      message.success('删除成功');
      fetchProjects();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async (values: FormValues) => {
    try {
      if (editData) {
        await projectsAPI.update(editData._id, values);
        message.success('更新成功');
      } else {
        await projectsAPI.create(values);
        message.success('创建成功');
      }
      setModalVisible(false);
      setEditData(null);
      fetchProjects();
    } catch (error) {
      message.error(editData ? '更新失败' : '创建失败');
    }
  };

  const handleViewMembers = async (project: Project) => {
    setCurrentProjectId(project._id);
    try {
      const res = await projectsAPI.getMembers(project._id);
      setCurrentProjectMembers(res);
      setMembersModalVisible(true);
    } catch (error) {
      message.error('获取成员列表失败');
    }
  };

  const handleAddMember = async (userId: string) => {
    try {
      await projectsAPI.addMember(currentProjectId, { userId, role: 'member' });
      message.success('添加成功');
      const res = await projectsAPI.getMembers(currentProjectId);
      setCurrentProjectMembers(res);
    } catch (error) {
      message.error('添加失败');
    }
  };

  const columns = [
    { title: '项目名称', dataIndex: 'name', key: 'name' },
    { title: 'App ID', dataIndex: 'appId', key: 'appId' },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => (s === 'active' ? '启用' : '禁用'),
    },
    {
      title: '成员数',
      dataIndex: 'members',
      key: 'members',
      render: (m: Project['members']) => m?.length || 0,
    },
    {
      title: '今日事件',
      dataIndex: 'stats',
      key: 'todayEvents',
      render: (stats?: ProjectStats) => stats?.todayEvents || 0,
    },
    {
      title: '总事件',
      dataIndex: 'stats',
      key: 'totalEvents',
      render: (stats?: ProjectStats) => stats?.totalEvents || 0,
    },
    {
      title: '用户数',
      dataIndex: 'stats',
      key: 'userCount',
      render: (stats?: ProjectStats) => stats?.userCount || 0,
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: Project) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Button icon={<UserOutlined />} onClick={() => handleViewMembers(record)}>
            成员
          </Button>
          {isSuperAdmin() && (
            <Button danger icon={<DeleteOutlined />} onClick={() => handleDelete(record._id)}>
              删除
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <Card
        extra={
          <Button type='primary' icon={<PlusOutlined />} onClick={handleAdd}>
            创建项目
          </Button>
        }
      >
        <Table columns={columns} dataSource={projects} rowKey='_id' />
      </Card>

      <Modal
        title={editData ? '编辑项目' : '创建项目'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setEditData(null);
        }}
        footer={null}
      >
        <Form initialValues={editData || {}} onFinish={handleSubmit}>
          <Form.Item name='name' label='项目名称' rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name='description' label='描述'>
            <Input.TextArea />
          </Form.Item>
          <Form.Item>
            <Button type='primary' htmlType='submit'>
              {editData ? '保存' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title='项目成员管理'
        open={membersModalVisible}
        onCancel={() => setMembersModalVisible(false)}
        footer={null}
        width={600}
      >
        <div style={{ marginBottom: 16 }}>
          <Select placeholder='添加成员' style={{ width: '100%' }} onSelect={handleAddMember}>
            {users
              .filter((u) => !currentProjectMembers.find((m) => m.user._id === u._id))
              .map((u) => (
                <Select.Option key={u._id} value={u._id}>
                  {u.name}
                </Select.Option>
              ))}
          </Select>
        </div>
        <Table
          columns={[
            { title: '用户名', dataIndex: ['user', 'username'], key: 'username' },
            { title: '姓名', dataIndex: ['user', 'name'], key: 'name' },
            {
              title: '角色',
              dataIndex: 'role',
              key: 'role',
              render: (r: string) => (r === 'admin' ? '管理员' : '成员'),
            },
          ]}
          dataSource={currentProjectMembers}
          rowKey={(r: Project['members'][0]) => r.user._id}
          pagination={false}
        />
      </Modal>
    </>
  );
}
