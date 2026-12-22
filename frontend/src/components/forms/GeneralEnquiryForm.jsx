import React, { useState } from 'react';
import { Form, Input, Button, App, Alert } from 'antd';
import { Send } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';

export function GeneralEnquiryForm({ compact = false }) {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleFinish = async (values) => {
    setSubmitting(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const { data } = await api.post('/general-enquiries', values);
      setSuccessMsg(data.message || 'Your enquiry has been submitted successfully.');
      message.success('Enquiry sent successfully!');
      form.resetFields();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not submit your enquiry.');
      setErrorMsg(msg);
      message.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
      {successMsg && (
        <Alert
          type="success"
          showIcon
          closable
          onClose={() => setSuccessMsg('')}
          message={successMsg}
          className="mb-5"
        />
      )}
      {errorMsg && (
        <Alert
          type="error"
          showIcon
          closable
          onClose={() => setErrorMsg('')}
          message={errorMsg}
          className="mb-5"
        />
      )}

      <Form form={form} layout="vertical" onFinish={handleFinish} size="large">
        <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'md:grid-cols-2'} gap-x-4`}>
          <Form.Item
            name="fullName"
            label="Full Name"
            rules={[{ required: true, message: 'Please enter your full name' }, { min: 2 }]}
          >
            <Input placeholder="Enter your full name" />
          </Form.Item>

          <Form.Item
            name="email"
            label="Email Address"
            rules={[
              { required: true, message: 'Please enter your email address' },
              { type: 'email', message: 'Enter a valid email' },
            ]}
          >
            <Input placeholder="you@example.com" />
          </Form.Item>

          <Form.Item
            name="phone"
            label="Phone Number"
            rules={[
              { required: true, message: 'Please enter your phone number' },
              { pattern: /^[+]?[0-9\s-]{8,16}$/, message: 'Enter a valid phone number' },
            ]}
          >
            <Input placeholder="+91 98765 43210" />
          </Form.Item>

          <Form.Item
            name="subject"
            label="Subject"
            rules={[{ required: true, message: 'Please enter a subject' }, { min: 3 }]}
          >
            <Input placeholder="e.g., Rental enquiry or listing help" />
          </Form.Item>
        </div>

        <Form.Item
          name="message"
          label="Message"
          rules={[
            { required: true, message: 'Please write your message' },
            { min: 10, message: 'Please write at least 10 characters' },
          ]}
        >
          <Input.TextArea rows={compact ? 3 : 4} placeholder="Tell us how we can help you..." />
        </Form.Item>

        <Button
          type="primary"
          htmlType="submit"
          loading={submitting}
          icon={<Send size={16} />}
          className="!bg-[#0d9488] hover:!bg-[#0f766e] !px-7 !h-11"
        >
          Submit Enquiry
        </Button>
      </Form>
    </div>
  );
}
