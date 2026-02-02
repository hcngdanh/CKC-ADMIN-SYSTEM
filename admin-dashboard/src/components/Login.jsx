import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined, LoginOutlined } from '@ant-design/icons';
import axios from 'axios';

function Login({ onLoginSuccess }) {
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      // Gọi API Login
      const res = await axios.post('http://localhost:5000/api/login', {
        email: values.email,
        password: values.password
      });

      if (res.data.success) {
        message.success('Xin chào Admin! Đang vào hệ thống...');
        // Lưu thông tin user vào localStorage để F5 không bị mất
        localStorage.setItem('admin_user', JSON.stringify(res.data.user));
        
        // Gọi hàm của cha để chuyển trang
        setTimeout(() => {
            onLoginSuccess(res.data.user);
        }, 1000);
      }
    } catch (error) {
      // Xử lý lỗi (Sai pass hoặc không quyền)
      const msg = error.response?.data?.message || "Lỗi kết nối server!";
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      height: '100vh', 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      background: 'linear-gradient(135deg, #001529 0%, #1890ff 100%)' 
    }}>
      <Card style={{ width: 400, borderRadius: 10, boxShadow: '0 4px 15px rgba(0,0,0,0.2)' }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <h2 style={{ color: '#1890ff', margin: 0 }}>CKC ADMIN</h2>
            <p style={{ color: '#888' }}>Vui lòng đăng nhập để quản trị</p>
        </div>

        <Form
          name="login_form"
          onFinish={onFinish}
          layout="vertical"
        >
          <Form.Item
            name="email"
            rules={[{ required: true, message: 'Vui lòng nhập Email!' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Email Admin" size="large" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: 'Vui lòng nhập Mật khẩu!' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Mật khẩu" size="large" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block size="large" loading={loading} icon={<LoginOutlined />}>
              ĐĂNG NHẬP
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}

// Cần import useState vì dùng ở trên
import { useState } from 'react';

export default Login;