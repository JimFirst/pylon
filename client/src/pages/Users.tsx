import { useState, useEffect } from 'react';
import { Card, Button, Modal, Form, Input, Select, Table, message, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { usersAPI } from '../services/api';

interface User {
  _id: string;
  username: string;
  name: string;
  email?: string;
  role: string;
  status: string;
}

interface FormValues {
  username: string;
  password: string;
  name: string;
  email?: string;
  role?: string;
}

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editData, setEditData] = useState<User | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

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

  const handleEdit = (user: User) => {
    setEditData(user);
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await usersAPI.delete(id);
      message.success('删除成功');
      fetchUsers();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async (values: FormValues) => {
    try {
      if (editData) {
        await usersAPI.update(editData._id, values);
        message.success('更新成功');
      } else {
        await usersAPI.create(values);
        message.success('创建成功');
      }
      setModalVisible(false);
      setEditData(null);
      fetchUsers();
    } catch (error) {
      message.error(editData ? '更新失败' : '创建失败');
    }
  };

  const columns = [
    { title: '用户名', dataIndex: 'username', key: 'username' },
    { title: '姓名', dataIndex: 'name', key: 'name' },
    { title: '邮箱', dataIndex: 'email', key: 'email' },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => {
        const roles: Record<string, string> = {
          super_admin: '超级管理员',
          project_admin: '项目管理员',
          member: '普通成员',
        };
        return roles[role] || role;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (status === 'active' ? '启用' : '禁用'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: User) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Button danger icon={<DeleteOutlined />} onClick={() => handleDelete(record._id)}>
            删除
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Card
        extra={
          <Button type='primary' icon={<PlusOutlined />} onClick={handleAdd}>
            创建用户
          </Button>
        }
      >
        <Table columns={columns} dataSource={users} rowKey='_id' />
      </Card>

      <Modal
        title={editData ? '编辑用户' : '创建用户'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setEditData(null);
        }}
        footer={null}
      >
        <Form initialValues={editData || {}} onFinish={handleSubmit} layout='vertical'>
          <Form.Item name='username' label='用户名' rules={[{ required: true }]}>
            <Input disabled={!!editData} />
          </Form.Item>
          {!editData && (
            <Form.Item name='password' label='密码' rules={[{ required: true }]}>
              <Input.Password />
            </Form.Item>
          )}
          <Form.Item name='name' label='姓名' rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name='email' label='邮箱'>
            <Input />
          </Form.Item>
          <Form.Item name='role' label='角色' initialValue='member'>
            <Select>
              <Select.Option value='super_admin'>超级管理员</Select.Option>
              <Select.Option value='project_admin'>项目管理员</Select.Option>
              <Select.Option value='member'>普通成员</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item>
            <Button type='primary' htmlType='submit'>
              {editData ? '保存' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
