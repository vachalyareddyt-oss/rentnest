import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Form, Input, Button, Alert, App } from 'antd';
import { LogIn, Mail, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../services/api';
import { getDashboardPath } from '../../utils/format';
import { BrandLogo } from '../../components/common/BrandLogo';

const DEMO_ACCOUNTS = [
  { label: 'Demo Tenant', email: 'tenant@rentnest.demo', password: 'Password@123' },
  { label: 'Demo Owner (Approved)', email: 'owner1@rentnest.demo', password: 'Password@123' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFinish = async (values) => {
    setLoading(true);
    setError('');
    try {
      const user = await login(values.email, values.password);
      message.success(`Welcome back, ${user.fullName.split(' ')[0]}!`);
      const from = location.state?.from;
      navigate(from || getDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-lg">
        {/* Visual Side */}
        <div className="hidden md:flex md:col-span-5 relative bg-[#0b1e33] text-white flex-col justify-between p-8">
          <img
            src="/images/apartment-ext-1.jpg"
            alt="RentNest apartment"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="relative z-10">
            <BrandLogo variant="dark" />
          </div>
          <div className="relative z-10 space-y-3">
            <h2 className="font-display text-2xl font-extrabold leading-snug">
              Find Your Perfect Place to Call Home.
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              Manage your wishlist, property visits, live owner chats, or property listings from one
              clean dashboard.
            </p>
          </div>
        </div>

        {/* Form Side */}
        <div className="md:col-span-7 p-7 sm:p-10">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0f2942]">
            Welcome Back
          </h1>
          <p className="text-sm text-slate-500 mt-1 mb-6">
            Log in to your RentNest account to continue.
          </p>

          {error && <Alert type="error" showIcon message={error} className="mb-5" />}

          <Form form={form} layout="vertical" onFinish={handleFinish} size="large">
            <Form.Item
              name="email"
              label="Email Address"
              rules={[
                { required: true, message: 'Please enter your email' },
                { type: 'email', message: 'Enter a valid email address' },
              ]}
            >
              <Input prefix={<Mail size={16} className="text-slate-400" />} placeholder="you@example.com" />
            </Form.Item>

            <Form.Item
              name="password"
              label="Password"
              rules={[{ required: true, message: 'Please enter your password' }]}
            >
              <Input.Password prefix={<Lock size={16} className="text-slate-400" />} placeholder="Enter your password" />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loading}
              icon={<LogIn size={16} />}
              className="!bg-[#0d9488] hover:!bg-[#0f766e] !h-11"
            >
              Login to RentNest
            </Button>
          </Form>

          <p className="text-sm text-center text-slate-600 mt-5">
            New to RentNest?{' '}
            <Link to="/register" className="font-semibold text-[#0d9488] hover:underline">
              Create an account
            </Link>
          </p>

          {/* Optional Demo Quick-Fill */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2.5">
              Quick-Fill Demonstration Accounts
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  type="button"
                  key={acc.email}
                  onClick={() => form.setFieldsValue({ email: acc.email, password: acc.password })}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                >
                  {acc.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-4">
              Are you a site administrator?{' '}
              <Link to="/admin/login" className="text-[#0f2942] font-semibold hover:underline">
                Sign in via Admin Portal
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
