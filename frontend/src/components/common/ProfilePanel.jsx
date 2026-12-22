import React, { useState } from 'react';
import { Form, Input, Button, Card, App, Divider } from 'antd';
import { useAuth } from '../../context/AuthContext';
import { api, extractErrorMessage } from '../../services/api';

export function ProfilePanel() {
  const { user, updateUserState } = useAuth();
  const { message } = App.useApp();
  const [saving, setSaving] = useState(false);
  const [changingPwd, setChangingPwd] = useState(false);
  const [pwdForm] = Form.useForm();

  const onSaveProfile = async (values) => {
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', values);
      updateUserState(data.user);
      message.success('Profile updated successfully.');
    } catch (err) {
      message.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onChangePassword = async (values) => {
    setChangingPwd(true);
    try {
      const { data } = await api.put('/auth/change-password', values);
      if (data?.user) {
        updateUserState(data.user);
      }
      message.success('Password updated successfully.');
      pwdForm.resetFields();
    } catch (err) {
      message.error(extractErrorMessage(err));
    } finally {
      setChangingPwd(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card title="Personal Information" className="!rounded-2xl !border-slate-200">
        <Form
          layout="vertical"
          initialValues={{
            fullName: user?.fullName,
            email: user?.email,
            phone: user?.phone,
            preferredCity: user?.preferredCity,
            bio: user?.bio,
          }}
          onFinish={onSaveProfile}
        >
          <Form.Item name="fullName" label="Full Name" rules={[{ required: true, min: 2 }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email Address">
            <Input disabled />
          </Form.Item>
          <Form.Item name="phone" label="Phone Number" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="preferredCity" label="Preferred City">
            <Input placeholder="e.g., Bengaluru" />
          </Form.Item>
          <Form.Item name="bio" label="About / Bio">
            <Input.TextArea rows={3} placeholder="Short bio or preferences..." />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={saving}>
            Save Profile
          </Button>
        </Form>
      </Card>

      <Card title="Security & Password" className="!rounded-2xl !border-slate-200">
        <p className="text-sm text-slate-500 mb-4">
          Use a strong password with at least 6 characters. Passwords are securely hashed with bcrypt.
        </p>
        <Divider />
        <Form form={pwdForm} layout="vertical" onFinish={onChangePassword}>
          <Form.Item name="currentPassword" label="Current Password" rules={[{ required: true }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label="New Password"
            rules={[{ required: true, min: 6, message: 'Minimum 6 characters' }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Confirm New Password"
            dependencies={['newPassword']}
            rules={[
              { required: true },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) return Promise.resolve();
                  return Promise.reject(new Error('Passwords do not match'));
                },
              }),
            ]}
          >
            <Input.Password />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={changingPwd}>
            Update Password
          </Button>
        </Form>
      </Card>
    </div>
  );
}
