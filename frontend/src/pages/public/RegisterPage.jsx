import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Form, Input, Button, Radio, Alert, App } from 'antd';
import { UserPlus, Home, Building2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../services/api';
import { getDashboardPath } from '../../utils/format';
import { BrandLogo } from '../../components/common/BrandLogo';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFinish = async (values) => {
    setLoading(true);
    setError('');
    try {
      const user = await register(values);
      message.success('Account created successfully!');
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[84vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-lg">
        <div className="hidden md:flex md:col-span-5 relative bg-[#0b1e33] text-white flex-col justify-between p-8">
          <img
            src="/images/villa-ext-1.jpg"
            alt="RentNest property"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="relative z-10">
            <BrandLogo variant="dark" />
          </div>
          <div className="relative z-10 space-y-3">
            <h2 className="font-display text-2xl font-extrabold leading-snug">
              Join RentNest Today
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              Create a Tenant account to save homes &amp; schedule visits, or register as a Property
              Owner to publish verified listings with optional 3D models.
            </p>
            <p className="text-xs text-teal-200 bg-white/10 rounded-lg px-3 py-2">
              Note: Administrator accounts are securely managed and cannot be created publicly.
            </p>
          </div>
        </div>

        <div className="md:col-span-7 p-7 sm:p-10">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0f2942]">
            Create Your Account
          </h1>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            Choose your account role and start exploring RentNest.
          </p>

          {error && <Alert type="error" showIcon message={error} className="mb-5" />}

          <Form
            layout="vertical"
            initialValues={{ role: 'tenant' }}
            onFinish={handleFinish}
            size="large"
          >
            <Form.Item name="role" label="Select Account Role" rules={[{ required: true }]}>
              <Radio.Group className="w-full grid grid-cols-2 gap-3">
                <Radio.Button
                  value="tenant"
                  className="!h-auto !py-3 !text-center !rounded-xl"
                >
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <Home size={16} /> Tenant
                  </span>
                </Radio.Button>
                <Radio.Button
                  value="owner"
                  className="!h-auto !py-3 !text-center !rounded-xl"
                >
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <Building2 size={16} /> Property Owner
                  </span>
                </Radio.Button>
              </Radio.Group>
            </Form.Item>

            <Form.Item
              name="fullName"
              label="Full Name"
              rules={[{ required: true, message: 'Enter your full name' }, { min: 2 }]}
            >
              <Input placeholder="Your full name" />
            </Form.Item>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
              <Form.Item
                name="email"
                label="Email Address"
                rules={[{ required: true }, { type: 'email', message: 'Valid email required' }]}
              >
                <Input placeholder="you@example.com" />
              </Form.Item>
              <Form.Item
                name="phone"
                label="Phone Number"
                rules={[
                  { required: true, message: 'Enter phone number' },
                  { pattern: /^[+]?[0-9\s-]{8,16}$/, message: 'Valid phone required' },
                ]}
              >
                <Input placeholder="+91 98765 43210" />
              </Form.Item>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
              <Form.Item
                name="password"
                label="Password"
                rules={[{ required: true, min: 6, message: 'Min 6 characters' }]}
              >
                <Input.Password placeholder="Create password" />
              </Form.Item>
              <Form.Item
                name="confirmPassword"
                label="Confirm Password"
                dependencies={['password']}
                rules={[
                  { required: true, message: 'Confirm password' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) return Promise.resolve();
                      return Promise.reject(new Error('Passwords do not match'));
                    },
                  }),
                ]}
              >
                <Input.Password placeholder="Confirm password" />
              </Form.Item>
            </div>

            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loading}
              icon={<UserPlus size={16} />}
              className="!bg-[#0d9488] hover:!bg-[#0f766e] !h-11 mt-1"
            >
              Register Account
            </Button>
          </Form>

          <p className="text-sm text-center text-slate-600 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#0d9488] hover:underline">
              Log in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
