import { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, message } from 'antd';
import {
  UserOutlined,
  BarChartOutlined,
  AlertOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { eventsAPI, projectsAPI } from '../services/api';

interface Stats {
  totalEvents: number;
  todayEvents: number;
  activeProjects: number;
  errorCount: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    totalEvents: 0,
    todayEvents: 0,
    activeProjects: 0,
    errorCount: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [eventsRes, projectsRes] = await Promise.all([eventsAPI.list(), projectsAPI.list()]);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const errorEvents = await eventsAPI.list({
          startDate: today.toISOString(),
        });

        setStats({
          totalEvents: eventsRes.total || 0,
          todayEvents: eventsRes.total || 0,
          activeProjects: projectsRes.filter((p: { status: string }) => p.status === 'active')
            .length,
          errorCount: errorEvents.total || 0,
        });
      } catch (error) {
        console.error(error);
        message.error('获取数据失败');
      }
    };

    fetchStats();
  }, []);

  const cards = [
    { title: '今日事件', value: stats.todayEvents, icon: <BarChartOutlined />, color: '#1890ff' },
    { title: '累计事件', value: stats.totalEvents, icon: <UserOutlined />, color: '#52c41a' },
    {
      title: '活跃项目',
      value: stats.activeProjects,
      icon: <ClockCircleOutlined />,
      color: '#faad14',
    },
    { title: '今日错误', value: stats.errorCount, icon: <AlertOutlined />, color: '#f5222d' },
  ];

  return (
    <Row gutter={16}>
      {cards.map((card, index) => (
        <Col span={6} key={index}>
          <Card>
            <Statistic
              title={card.title}
              value={card.value}
              prefix={card.icon}
              valueStyle={{ color: card.color }}
            />
          </Card>
        </Col>
      ))}
    </Row>
  );
}
