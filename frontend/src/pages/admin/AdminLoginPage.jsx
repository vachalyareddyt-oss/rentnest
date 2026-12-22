import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Form, Input, Button, Alert, App } from 'antd';
import { ShieldCheck, User, Lock, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../services/api';
import { BrandLogo } from '../../components/common/BrandLogo';

export function AdminLoginPage() {
  const { adminLogin, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated && user?.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleFinish = async (values) => {
    setLoading(true);
    setError('');
    try {
      const adminUser = await adminLogin(values.username, values.password);
      if (adminUser?.role !== 'admin') {
        setError('Access denied. Only administrator accounts are allowed.');
        return;
      }
      message.success('Administrator authentication successful.');
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid administrator username or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1e33] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-[#0f2942] px-8 py-7 text-white text-center">
          <div className="flex justify-center mb-3">
            <BrandLogo variant="dark" size="md" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-teal-300 text-xs font-semibold">
            <ShieldCheck size={14} /> Restricted Administrator Sign-In
          </div>
        </div>

        <div className="p-7 sm:p-8">
          <h1 className="font-display text-2xl font-extrabold text-[#0f2942]">
            Admin Login
          </h1>
          <p className="text-sm text-slate-500 mt-1 mb-6">
            Enter your administrator username and password to access the control dashboard.
          </p>

          {error && (
            <Alert
              type="error"
              showIcon
              message={error}
              className="mb-5"
            />
          )}

          <Form form={form} layout="vertical" onFinish={handleFinish} size="large" autoComplete="off">
            <Form.Item
              name="username"
              label="Admin Username"
              rules={[{ required: true, message: 'Please enter the administrator username' }]}
            >
              <Input
                prefix={<User size={16} className="text-slate-400" />}
                placeholder="Enter admin username"
                autoComplete="username"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Password"
              rules={[{ required: true, message: 'Please enter the administrator password' }]}
            >
              <Input.Password
                prefix={<Lock size={16} className="text-slate-400" />}
                placeholder="Enter password"
                autoComplete="current-password"
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loading}
              icon={<ShieldCheck size={16} />}
              className="!bg-[#0f2942] hover:!bg-[#0d9488] !h-11"
            >
              Sign In to Admin Dashboard
            </Button>
          </Form>

          <p className="text-xs text-slate-400 mt-5 text-center leading-relaxed">
            Tenant and Property Owner accounts cannot authenticate through this portal.
          </p>

          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0f2942]"
            >
              <ArrowLeft size={14} /> Return to RentNest Marketplace
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
