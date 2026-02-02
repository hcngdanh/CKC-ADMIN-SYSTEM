import { useEffect, useState, useMemo, useCallback } from 'react';
import { Layout, Card, Statistic, Row, Col, notification, Table, Tag, Dropdown, Avatar, Modal, Button, Image, Descriptions, Divider } from 'antd';
import { ShoppingCartOutlined, DollarCircleOutlined, UserOutlined, RiseOutlined, LogoutOutlined, DownOutlined, EyeOutlined, PrinterOutlined } from '@ant-design/icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import io from 'socket.io-client';
import axios from 'axios';
import Login from './components/Login';

const { Header, Content } = Layout;

const formatCurrency = (value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
const formatDate = (dateString) => new Date(dateString).toLocaleString('vi-VN');

function App() {
  const [user, setUser] = useState(null);
  const [revenueData, setRevenueData] = useState([]);
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({ totalOrders: 0, totalRevenue: 0, totalUsers: 0 });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [currentOrderDetails, setCurrentOrderDetails] = useState([]);
  const [currentOrderInfo, setCurrentOrderInfo] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('admin_user');
    if (savedUser) setUser(JSON.parse(savedUser));
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [revRes, ordRes, sumRes] = await Promise.all([
        axios.get('http://localhost:5000/api/revenue'),
        axios.get('http://localhost:5000/api/orders'),
        axios.get('http://localhost:5000/api/summary')
      ]);
      setRevenueData(revRes.data);
      setOrders(ordRes.data);
      setSummary(sumRes.data);
    } catch (error) {
      console.error(error);
    }
  }, []);

  useEffect(() => {
    let socket;
    if (user) {
      socket = io('http://localhost:5000');
      fetchData();

      socket.on('new_order', (newOrder) => {
        notification.success({
          message: '🔔 CÓ ĐƠN HÀNG MỚI!',
          description: `Khách ${newOrder.ReceiverName} vừa đặt ${formatCurrency(newOrder.TotalAmount)}`,
          placement: 'topRight',
          duration: 5,
        });
        fetchData();
      });
    }
    return () => socket?.disconnect();
  }, [user, fetchData]);

  const handleLogout = () => {
    localStorage.removeItem('admin_user');
    setUser(null);
    notification.info({ message: 'Đã đăng xuất thành công!' });
  };

  const handleViewDetails = async (orderId) => {
    try {
      setSelectedOrderId(orderId);
      const res = await axios.get(`http://localhost:5000/api/orders/${orderId}/details`);
      if (res.data.success) {
        setCurrentOrderInfo(res.data.info);
        setCurrentOrderDetails(res.data.products);
        setIsModalOpen(true);
      }
    } catch (error) {
      notification.error({ message: 'Lỗi tải chi tiết đơn hàng' });
    }
  };

  const columns = useMemo(() => [
    { title: 'ID', dataIndex: 'OrderID', key: 'OrderID', render: t => <b>#{t}</b> },
    { title: 'Khách Hàng', dataIndex: 'ReceiverName', key: 'ReceiverName', render: t => <b style={{ color: '#1890ff' }}>{t}</b> },
    { title: 'Tổng Tiền', dataIndex: 'TotalAmount', key: 'TotalAmount', render: v => formatCurrency(v) },
    {
      title: 'Trạng Thái', dataIndex: 'OrderStatus', key: 'OrderStatus',
      render: s => <Tag color={s === 'Hoàn thành' ? 'green' : s === 'Đã hủy' ? 'red' : 'orange'}>{s}</Tag>
    },
    { title: 'Ngày Đặt', dataIndex: 'OrderDate', key: 'OrderDate', render: d => formatDate(d) },
    {
      title: 'Hành động',
      key: 'action',
      render: (_, record) => (
        <Button type="primary" icon={<EyeOutlined />} size="small" onClick={() => handleViewDetails(record.OrderID)}>
          Xem
        </Button>
      ),
    },
  ], []);

  const detailColumns = useMemo(() => [
    {
      title: 'Ảnh', dataIndex: 'Thumbnail', key: 'Thumbnail', align: 'center',
      render: (src) => <Image width={50} src={src} fallback="https://via.placeholder.com/50" />
    },
    { title: 'Tên Sản Phẩm', dataIndex: 'ProductName', key: 'ProductName' },
    { title: 'Số Lượng', dataIndex: 'Quantity', key: 'Quantity', align: 'center' },
    {
      title: 'Đơn Giá', dataIndex: 'UnitPrice', key: 'UnitPrice', align: 'right',
      render: v => formatCurrency(v)
    },
    {
      title: 'Thành Tiền', dataIndex: 'TotalPrice', key: 'TotalPrice', align: 'right',
      render: v => <b style={{ color: '#d4380d' }}>{formatCurrency(v)}</b>
    }
  ], []);

  const userMenuItems = [
    { key: '1', label: 'Thông tin tài khoản', icon: <UserOutlined /> },
    { type: 'divider' },
    { key: 'logout', label: 'Đăng xuất', icon: <LogoutOutlined />, danger: true, onClick: handleLogout },
  ];

  if (!user) return <Login onLoginSuccess={(userData) => setUser(userData)} />;

  return (
    <Layout style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      <Header style={{ background: '#001529', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ color: '#fff', fontSize: '18px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <RiseOutlined /> HỆ THỐNG QUẢN TRỊ CKC
        </div>
        <Dropdown menu={{ items: userMenuItems }} trigger={['click', 'hover']}>
          <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', color: '#fff' }}>
            <Avatar style={{ backgroundColor: '#1890ff' }} icon={<UserOutlined />} />
            <span style={{ fontWeight: 500 }}>{user.name || "Administrator"}</span>
            <DownOutlined style={{ fontSize: '12px' }} />
          </div>
        </Dropdown>
      </Header>

      <Content style={{ padding: '24px' }}>
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col span={8}><Card bordered={false} hoverable><Statistic title="Tổng Đơn Hàng" value={summary.totalOrders} prefix={<ShoppingCartOutlined />} valueStyle={{ color: '#1890ff' }} /></Card></Col>
          <Col span={8}><Card bordered={false} hoverable><Statistic title="Doanh Thu Thực Tế" value={summary.totalRevenue} precision={0} prefix={<DollarCircleOutlined />} suffix="₫" valueStyle={{ color: '#3f8600' }} /></Card></Col>
          <Col span={8}><Card bordered={false} hoverable><Statistic title="Tổng User" value={summary.totalUsers} prefix={<UserOutlined />} valueStyle={{ color: '#cf1322' }} /></Card></Col>
        </Row>

        <Row gutter={16}>
          <Col span={24} style={{ marginBottom: 24 }}>
            <Card title="Biểu Đồ Doanh Thu" bordered={false}>
              <div style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Bar dataKey="revenue" fill="#1890ff" barSize={50} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Col>

          <Col span={24}>
            <Card title="Đơn Hàng Gần Đây" bordered={false}>
              <Table dataSource={orders} columns={columns} rowKey="OrderID" pagination={false} />
            </Card>
          </Col>
        </Row>

        <Modal
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span>Chi tiết đơn hàng #{selectedOrderId}</span>
              {currentOrderInfo && (
                <Tag color={currentOrderInfo.OrderStatus === 'Hoàn thành' ? 'green' : currentOrderInfo.OrderStatus === 'Đã hủy' ? 'red' : 'orange'}>
                  {currentOrderInfo.OrderStatus}
                </Tag>
              )}
            </div>
          }
          open={isModalOpen}
          onCancel={() => setIsModalOpen(false)}
          footer={[
            <Button key="print" icon={<PrinterOutlined />} onClick={() => window.print()}>In Hóa Đơn</Button>,
            <Button key="close" type="primary" onClick={() => setIsModalOpen(false)}>Đóng</Button>
          ]}
          width={800}
          style={{ top: 20 }}
        >
          {currentOrderInfo ? (
            <>
              <Descriptions title="Thông tin giao hàng" bordered column={2} size="small" layout="horizontal">
                <Descriptions.Item label="Người nhận">{currentOrderInfo.ReceiverName}</Descriptions.Item>
                <Descriptions.Item label="Số điện thoại">{currentOrderInfo.PhoneNumber || "Chưa cập nhật"}</Descriptions.Item>
                <Descriptions.Item label="Email">{currentOrderInfo.Email || "Chưa cập nhật"}</Descriptions.Item>
                <Descriptions.Item label="Ngày đặt">{formatDate(currentOrderInfo.OrderDate)}</Descriptions.Item>
                <Descriptions.Item label="Địa chỉ giao" span={2}>{currentOrderInfo.ShipAddress}</Descriptions.Item>
                <Descriptions.Item label="Thanh toán" span={2}>
                  <Tag color="blue">{currentOrderInfo.PaymentMethod || "Tiền mặt"}</Tag>
                </Descriptions.Item>
              </Descriptions>

              <Divider orientation="left">Danh sách sản phẩm</Divider>

              <Table
                dataSource={currentOrderDetails}
                columns={detailColumns}
                rowKey="ProductID"
                pagination={false}
                bordered
                size="small"
                summary={(pageData) => {
                  let total = 0;
                  pageData.forEach(({ TotalPrice }) => { total += TotalPrice; });
                  return (
                    <Table.Summary.Row>
                      <Table.Summary.Cell index={0} colSpan={4} style={{ textAlign: 'right', fontWeight: 'bold' }}>
                        TỔNG THANH TOÁN:
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={1}>
                        <b style={{ color: 'red', fontSize: '16px' }}>{formatCurrency(total)}</b>
                      </Table.Summary.Cell>
                    </Table.Summary.Row>
                  );
                }}
              />
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '20px' }}>Đang tải thông tin...</div>
          )}
        </Modal>
      </Content>
    </Layout>
  );
}

export default App;