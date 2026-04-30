import { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Select,
  DatePicker,
  Input,
  Button,
  message,
  Tag,
  Tooltip,
  Typography,
  Collapse,
} from 'antd';
import {
  InfoCircleOutlined,
  BugOutlined,
  ClockCircleOutlined,
  ThunderboltOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { eventsAPI, projectsAPI } from '../services/api';
import { getUser, User } from '../utils/auth';
import type { ExpandableConfig } from 'antd';

const { RangePicker } = DatePicker;
const { Panel } = Collapse;
const { Text } = Typography;

interface Project {
  _id: string;
  name: string;
  appId: string;
}

interface EventProperties {
  url?: string;
  referrer?: string;
  title?: string;
  tag?: string;
  text?: string;
  id?: string;
  className?: string;
  href?: string;
  name?: string;
  type?: string;
  message?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  stack?: string;
  domContentLoaded?: number;
  load?: number;
  firstContentfulPaint?: number;
  timeToFirstByte?: number;
  resourceUrl?: string;
  resourceType?: string;
  status?: number;
  duration?: number;
  [key: string]: unknown;
}

interface Event {
  _id: string;
  projectId: string;
  appId: string;
  eventType: string;
  eventName: string;
  pageUrl: string;
  userId?: string;
  createdAt: string;
  properties?: EventProperties;
}

export default function Events() {
  const [events, setEvents] = useState<Event[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [filters, setFilters] = useState({
    appId: '',
    eventType: '',
    eventName: '',
    startDate: '',
    endDate: '',
  });
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([]);

  const user = getUser() as User | null;

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [page, filters]);

  const fetchProjects = async () => {
    try {
      const res = await projectsAPI.list();
      setProjects(res);
    } catch (error) {
      message.error('获取项目列表失败');
    }
  };

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await eventsAPI.list({
        ...filters,
        page,
        pageSize,
      });
      setEvents(res.data);
      setTotal(res.total);
    } catch (error) {
      message.error('获取失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    setFilters((prev) => ({ ...prev, eventName: value }));
    setPage(1);
  };

  const handleProjectChange = (value: string) => {
    setFilters((prev) => ({ ...prev, appId: value }));
    setPage(1);
  };

  const handleDateChange = (dates: unknown) => {
    if (dates) {
      const [start, end] = dates as [Date, Date];
      setFilters((prev) => ({
        ...prev,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
      }));
    } else {
      setFilters((prev) => ({ ...prev, startDate: '', endDate: '' }));
    }
    setPage(1);
  };

  const getEventTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      pageview: 'blue',
      click: 'green',
      performance: 'orange',
      js_error: 'red',
      resource_error: 'red',
      api_error: 'red',
      blank_screen: 'magenta',
      crash: 'red',
      custom: 'default',
    };
    return colors[type] || 'default';
  };

  const getEventTypeIcon = (type: string) => {
    const icons: Record<string, React.ReactNode> = {
      pageview: <InfoCircleOutlined />,
      click: <InfoCircleOutlined />,
      performance: <ClockCircleOutlined />,
      js_error: <BugOutlined />,
      resource_error: <WarningOutlined />,
      api_error: <WarningOutlined />,
      blank_screen: <ThunderboltOutlined />,
      crash: <WarningOutlined />,
      custom: <InfoCircleOutlined />,
    };
    return icons[type] || <InfoCircleOutlined />;
  };

  const formatPropertyValue = (value: unknown): string => {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'number') {
      return value.toFixed(2);
    }
    if (typeof value === 'boolean') {
      return value ? '是' : '否';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  };

  const getPropertyLabel = (key: string): string => {
    const labels: Record<string, string> = {
      url: '页面URL',
      referrer: '来源页面',
      title: '页面标题',
      tag: '元素标签',
      text: '元素文本',
      id: '元素ID',
      className: '元素类名',
      href: '链接地址',
      name: '元素名称',
      type: '元素类型',
      message: '错误信息',
      filename: '文件名',
      lineno: '行号',
      colno: '列号',
      stack: '堆栈信息',
      domContentLoaded: 'DOM加载耗时',
      load: '页面加载耗时',
      firstContentfulPaint: '首次内容绘制',
      timeToFirstByte: '首字节时间',
      resourceUrl: '资源URL',
      resourceType: '资源类型',
      status: '状态码',
      duration: '持续时间',
    };
    return labels[key] || key;
  };

  const getPerformanceMetrics = (props: EventProperties) => {
    const metrics = [
      { key: 'domContentLoaded', label: 'DOMContentLoaded', unit: 'ms' },
      { key: 'load', label: '页面加载', unit: 'ms' },
      { key: 'firstContentfulPaint', label: '首次内容绘制', unit: 'ms' },
      { key: 'timeToFirstByte', label: 'TTFB', unit: 'ms' },
    ];

    return metrics
      .filter((m) => props[m.key] !== undefined)
      .map((m) => ({
        label: m.label,
        value: (props[m.key] as number).toFixed(2),
        unit: m.unit,
      }));
  };

  const renderPropertiesDetail = (event: Event) => {
    if (!event.properties || Object.keys(event.properties).length === 0) {
      return <Text type='secondary'>无详细信息</Text>;
    }

    const props = event.properties;

    if (event.eventType === 'performance') {
      const metrics = getPerformanceMetrics(props);
      return (
        <div style={{ padding: '8px 0' }}>
          <Text strong style={{ marginBottom: 12, display: 'block' }}>
            性能指标
          </Text>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
            {metrics.map((m, i) => (
              <div
                key={i}
                style={{
                  background: '#f5f5f5',
                  padding: 12,
                  borderRadius: 4,
                  borderLeft: '3px solid #faad14',
                }}
              >
                <Text type='secondary' style={{ fontSize: 12 }}>
                  {m.label}
                </Text>
                <div style={{ fontSize: 18, fontWeight: 600, color: '#faad14' }}>
                  {m.value}
                  <span style={{ fontSize: 12, marginLeft: 4 }}>{m.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (event.eventType === 'js_error' || event.eventType === 'api_error') {
      return (
        <div style={{ padding: '8px 0' }}>
          <div style={{ marginBottom: 12 }}>
            <Text type='secondary' style={{ fontSize: 12 }}>
              错误信息
            </Text>
            <div
              style={{
                background: '#fff2f0',
                border: '1px solid #ffccc7',
                padding: 12,
                borderRadius: 4,
                marginTop: 4,
              }}
            >
              <Text type='danger' style={{ fontFamily: 'monospace' }}>
                {props.message}
              </Text>
            </div>
          </div>
          {(props.stack || props.filename) && (
            <div style={{ marginBottom: 12 }}>
              <Text type='secondary' style={{ fontSize: 12 }}>
                堆栈信息
              </Text>
              <pre
                style={{
                  background: '#f5f5f5',
                  padding: 12,
                  borderRadius: 4,
                  fontSize: 12,
                  overflow: 'auto',
                  maxHeight: 150,
                  fontFamily: 'monospace',
                }}
              >
                {props.filename && `${props.filename}:${props.lineno}:${props.colno}\n`}
                {props.stack || '无堆栈信息'}
              </pre>
            </div>
          )}
        </div>
      );
    }

    if (event.eventType === 'click') {
      return (
        <div style={{ padding: '8px 0' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {[
              { label: '元素标签', value: props.tag },
              { label: '元素文本', value: props.text },
              { label: '元素ID', value: props.id },
            ].map((item, i) => (
              <div key={i} style={{ background: '#f5f5f5', padding: 12, borderRadius: 4 }}>
                <Text type='secondary' style={{ fontSize: 12 }}>
                  {item.label}
                </Text>
                <div style={{ marginTop: 4, wordBreak: 'break-all' }}>{item.value || '-'}</div>
              </div>
            ))}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 12,
              marginTop: 12,
            }}
          >
            {[
              { label: '链接地址', value: props.href },
              { label: '元素类名', value: props.className },
            ].map((item, i) => (
              <div key={i} style={{ background: '#f5f5f5', padding: 12, borderRadius: 4 }}>
                <Text type='secondary' style={{ fontSize: 12 }}>
                  {item.label}
                </Text>
                <div style={{ marginTop: 4, wordBreak: 'break-all', fontSize: 12 }}>
                  {item.value || '-'}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div style={{ padding: '8px 0' }}>
        <Collapse ghost>
          <Panel
            header={
              <Text type='secondary' style={{ fontSize: 12 }}>
                查看全部属性 ({Object.keys(props).length})
              </Text>
            }
            key='all'
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {Object.entries(props).map(([key, value]) => (
                <div
                  key={key}
                  style={{
                    background: '#fafafa',
                    padding: 8,
                    borderRadius: 4,
                    borderLeft: '2px solid #d9d9d9',
                  }}
                >
                  <Text type='secondary' style={{ fontSize: 11 }}>
                    {getPropertyLabel(key)}
                  </Text>
                  <div style={{ wordBreak: 'break-all', fontSize: 13 }}>
                    {formatPropertyValue(value)}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </Collapse>
      </div>
    );
  };

  const expandedRowRender = (event: Event) => {
    return (
      <div style={{ padding: '16px 0' }}>
        <div style={{ marginBottom: 12 }}>
          <Text strong>事件详情</Text>
          <Text type='secondary' style={{ marginLeft: 8, fontSize: 12 }}>
            {getEventTypeIcon(event.eventType)} {event.eventType}
          </Text>
        </div>
        {renderPropertiesDetail(event)}
      </div>
    );
  };

  const columns = [
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (date: string) => new Date(date).toLocaleString(),
    },
    {
      title: '项目',
      dataIndex: 'appId',
      key: 'appId',
      width: 150,
      render: (appId: string) => {
        const project = projects.find((p) => p.appId === appId);
        return project ? project.name : appId;
      },
    },
    {
      title: '事件类型',
      dataIndex: 'eventType',
      key: 'eventType',
      width: 120,
      render: (type: string) => (
        <Tag icon={getEventTypeIcon(type)} color={getEventTypeColor(type)}>
          {type}
        </Tag>
      ),
    },
    {
      title: '事件名称',
      dataIndex: 'eventName',
      key: 'eventName',
      width: 150,
      ellipsis: true,
    },
    {
      title: '页面',
      dataIndex: 'pageUrl',
      key: 'pageUrl',
      ellipsis: true,
      width: 200,
      render: (url: string) => (
        <Tooltip title={url}>
          <span
            style={{
              display: 'inline-block',
              maxWidth: 180,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {url}
          </span>
        </Tooltip>
      ),
    },
    {
      title: '用户ID',
      dataIndex: 'userId',
      key: 'userId',
      width: 120,
      render: (userId: string) => userId || <Text type='secondary'>匿名</Text>,
    },
    {
      title: '属性',
      key: 'properties',
      width: 80,
      render: (_: unknown, record: Event) => (
        <Tooltip
          title={
            record.properties && Object.keys(record.properties).length > 0
              ? '点击查看详情'
              : '无属性'
          }
        >
          <Tag
            color={
              record.properties && Object.keys(record.properties).length > 0 ? 'blue' : 'default'
            }
          >
            {record.properties ? Object.keys(record.properties).length : 0} 项
          </Tag>
        </Tooltip>
      ),
    },
  ];

  const expandable: ExpandableConfig<Event> = {
    expandedRowRender,
    expandedRowKeys,
    onExpandedRowsChange: (keys) => setExpandedRowKeys(keys as string[]),
  };

  return (
    <Card>
      <div style={{ marginBottom: 16, display: 'flex', gap: 16 }}>
        <Select
          placeholder='选择项目'
          style={{ width: 200 }}
          value={filters.appId}
          onChange={handleProjectChange}
          allowClear
        >
          {projects.map((p) => (
            <Select.Option key={p._id} value={p.appId}>
              {p.name}
            </Select.Option>
          ))}
        </Select>
        <Input.Search placeholder='搜索事件名称' onSearch={handleSearch} style={{ width: 200 }} />
        <RangePicker onChange={handleDateChange} />
      </div>
      <Table
        columns={columns}
        dataSource={events}
        rowKey='_id'
        loading={loading}
        expandable={expandable}
        pagination={{
          current: page,
          pageSize,
          total,
          onChange: (p) => setPage(p),
          showSizeChanger: false,
        }}
      />
    </Card>
  );
}
