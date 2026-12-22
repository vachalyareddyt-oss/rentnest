import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Table, Tag, Button, Input, Select, Switch, Modal, Form, Popconfirm, App, Alert } from 'antd';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Building2,
  CalendarCheck,
  Inbox,
  Bell,
  User,
  Trash2,
  Search,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { ProfilePanel } from '../../components/common/ProfilePanel';
import { NotificationsPanel } from '../../components/common/NotificationsPanel';
import { useAuth } from '../../context/AuthContext';
import { api, extractErrorMessage } from '../../services/api';
import { formatDate, formatPriceLabel } from '../../utils/format';

export function AdminDashboard() {
  const { user } = useAuth();
  const { message } = App.useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const [stats, setStats] = useState({});
  const [activities, setActivities] = useState([]);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [verifications, setVerifications] = useState([]);
  const [properties, setProperties] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [generalEnquiries, setGeneralEnquiries] = useState([]);

  const [reviewModal, setReviewModal] = useState(null); // { type: 'owner'|'property'|'enquiry', item }
  const [submitting, setSubmitting] = useState(false);
  const [reviewForm] = Form.useForm();

  const loadAll = useCallback(async () => {
    try {
      const [sRes, uRes, vRes, pRes, bRes, gRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get(`/admin/users${userSearch ? `?search=${encodeURIComponent(userSearch)}` : ''}`),
        api.get('/admin/verifications'),
        api.get('/admin/properties'),
        api.get('/admin/bookings'),
        api.get('/admin/general-enquiries'),
      ]);
      setStats(sRes.data.stats || {});
      setActivities(sRes.data.activities || []);
      setUsers(uRes.data.users || []);
      setVerifications(vRes.data.owners || []);
      setProperties(pRes.data.properties || []);
      setBookings(bRes.data.bookings || []);
      setGeneralEnquiries(gRes.data.enquiries || []);
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const setTab = (key) => {
    const p = new URLSearchParams(searchParams);
    p.set('tab', key);
    setSearchParams(p);
  };

  const handleToggleActive = async (id, isActive) => {
    try {
      await api.patch(`/admin/users/${id}`, { isActive });
      message.success(isActive ? 'User activated.' : 'User deactivated.');
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
  };

  const handleRoleChange = async (id, role) => {
    try {
      await api.patch(`/admin/users/${id}`, { role });
      message.success('User role updated.');
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
  };

  const handleDeleteUser = async (id) => {
    try {
      await api.delete(`/admin/users/${id}`);
      message.success('User deleted.');
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
  };

  const handleDeleteProperty = async (id) => {
    try {
      await api.delete(`/admin/properties/${id}`);
      message.success('Property removed.');
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
  };

  const submitReview = async (values) => {
    setSubmitting(true);
    try {
      if (reviewModal.type === 'owner') {
        await api.patch(`/admin/verifications/${reviewModal.item._id}`, values);
        message.success('Owner verification updated.');
      } else if (reviewModal.type === 'property') {
        await api.patch(`/admin/properties/${reviewModal.item._id}/review`, values);
        message.success('Property status updated.');
      } else if (reviewModal.type === 'enquiry') {
        await api.patch(`/admin/general-enquiries/${reviewModal.item._id}`, values);
        message.success('General enquiry updated.');
      }
      setReviewModal(null);
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const navItems = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
    { key: 'users', label: 'User Management', icon: <Users size={17} /> },
    { key: 'verifications', label: 'Owner Verifications', icon: <ShieldCheck size={17} />, badge: stats.pendingVerifications || 0 },
    { key: 'properties', label: 'Properties', icon: <Building2 size={17} />, badge: stats.pendingProperties || 0 },
    { key: 'bookings', label: 'Bookings', icon: <CalendarCheck size={17} /> },
    { key: 'enquiries', label: 'General Enquiries', icon: <Inbox size={17} />, badge: stats.newGeneralEnquiries || 0 },
    { key: 'notifications', label: 'Notifications', icon: <Bell size={17} /> },
    { key: 'profile', label: 'Admin Profile', icon: <User size={17} /> },
  ];

  const userCols = [
    { title: 'Name', render: (_, r) => <div><div className="font-semibold text-[#0f2942]">{r.fullName}</div><div className="text-xs text-slate-400">{r.email}</div></div> },
    { title: 'Phone', dataIndex: 'phone' },
    {
      title: 'Role',
      dataIndex: 'role',
      render: (v, r) => (
        <Select
          size="small"
          value={v}
          className="w-28"
          onChange={(role) => handleRoleChange(r._id, role)}
          options={['tenant', 'owner', 'admin'].map((o) => ({ label: o, value: o }))}
        />
      ),
    },
    {
      title: 'Active',
      dataIndex: 'isActive',
      render: (v, r) => <Switch size="small" checked={v} onChange={(checked) => handleToggleActive(r._id, checked)} />,
    },
    { title: 'Joined', dataIndex: 'createdAt', render: (v) => formatDate(v) },
    {
      title: 'Action',
      render: (_, r) => (
        <Popconfirm title="Delete this user account?" onConfirm={() => handleDeleteUser(r._id)}>
          <Button size="small" danger icon={<Trash2 size={13} />} />
        </Popconfirm>
      ),
    },
  ];

  const verCols = [
    { title: 'Owner', render: (_, r) => <div><div className="font-semibold">{r.fullName}</div><div className="text-xs text-slate-400">{r.email} • {r.phone}</div></div> },
    { title: 'ID Proof', render: (_, r) => `${r.ownerVerification?.idProofType || '—'} (${r.ownerVerification?.idProofNumber || '—'})` },
    { title: 'Status', render: (_, r) => <Tag color={r.ownerVerification?.status === 'approved' ? 'green' : r.ownerVerification?.status === 'rejected' ? 'red' : 'gold'}>{r.ownerVerification?.status}</Tag> },
    { title: 'Submitted', render: (_, r) => formatDate(r.ownerVerification?.submittedAt) },
    {
      title: 'Action',
      render: (_, r) => (
        <Button
          size="small"
          type="primary"
          onClick={() => {
            setReviewModal({ type: 'owner', item: r });
            reviewForm.setFieldsValue({ status: 'approved', adminNotes: r.ownerVerification?.adminNotes || '' });
          }}
        >
          Review
        </Button>
      ),
    },
  ];

  const propCols = [
    {
      title: 'Property',
      render: (_, r) => (
        <div>
          <Link to={`/properties/${r._id}`} className="font-semibold text-[#0f2942] hover:text-teal-600">{r.title}</Link>
          <div className="text-xs text-slate-400">{r.propertyCode} • {r.city} {r.isDemoData && <Tag className="!ml-1 !text-[10px]">DEMO</Tag>}</div>
        </div>
      ),
    },
    { title: 'Owner', render: (_, r) => r.owner?.fullName || '—' },
    { title: 'Price', render: (_, r) => formatPriceLabel(r) },
    { title: 'Approval', dataIndex: 'approvalStatus', render: (v) => <Tag color={v === 'approved' ? 'green' : v === 'rejected' ? 'red' : 'gold'}>{v}</Tag> },
    {
      title: 'Actions',
      render: (_, r) => (
        <div className="flex gap-1.5">
          <Button
            size="small"
            type="primary"
            onClick={() => {
              setReviewModal({ type: 'property', item: r });
              reviewForm.setFieldsValue({ approvalStatus: r.approvalStatus === 'pending' ? 'approved' : r.approvalStatus, adminNotes: r.adminNotes || '' });
            }}
          >
            Review
          </Button>
          <Popconfirm title="Remove this listing permanently?" onConfirm={() => handleDeleteProperty(r._id)}>
            <Button size="small" danger icon={<Trash2 size={13} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  const bookingCols = [
    { title: 'Property', render: (_, r) => r.property?.title || '—' },
    { title: 'Tenant', render: (_, r) => `${r.tenantName} (${r.contactNumber})` },
    { title: 'Owner', render: (_, r) => r.owner?.fullName || '—' },
    { title: 'Visit Date', dataIndex: 'preferredVisitDate', render: (v) => formatDate(v) },
    { title: 'Status', dataIndex: 'status', render: (v) => <Tag color={v === 'Approved' ? 'green' : v === 'Rejected' ? 'red' : v === 'Pending' ? 'gold' : 'default'}>{v}</Tag> },
  ];

  const genEnqCols = [
    { title: 'Sender', render: (_, r) => <div><div className="font-semibold">{r.fullName}</div><div className="text-xs text-slate-400">{r.email} • {r.phone}</div></div> },
    { title: 'Subject & Message', render: (_, r) => <div><div className="font-semibold text-xs">{r.subject}</div><div className="text-xs text-slate-500 max-w-md">{r.message}</div></div> },
    { title: 'Status', dataIndex: 'status', render: (v) => <Tag color={v === 'Resolved' ? 'green' : v === 'In Review' ? 'blue' : 'gold'}>{v}</Tag> },
    { title: 'Received', dataIndex: 'createdAt', render: (v) => formatDate(v) },
    {
      title: 'Action',
      render: (_, r) => (
        <Button
          size="small"
          onClick={() => {
            setReviewModal({ type: 'enquiry', item: r });
            reviewForm.setFieldsValue({ status: r.status, adminNotes: r.adminNotes || '' });
          }}
        >
          Update
        </Button>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Administrator Console"
      subtitle="Platform oversight for users, owner verifications, property approvals, bookings, and support enquiries."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setTab}
    >
      {user?.mustChangePassword && (
        <Alert
          type="warning"
          showIcon
          className="mb-6 !rounded-xl"
          message="Security Notice: You are using the initial administrator development password."
          description="Please change your password before deploying RentNest to production."
          action={
            activeTab !== 'profile' && (
              <Button size="small" type="primary" onClick={() => setTab('profile')}>
                Change Password
              </Button>
            )
          }
        />
      )}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Users', value: stats.totalUsers || 0 },
              { label: 'Tenants', value: stats.totalTenants || 0 },
              { label: 'Property Owners', value: stats.totalOwners || 0 },
              { label: 'Total Properties', value: stats.totalProperties || 0 },
              { label: 'Approved Listings', value: stats.approvedProperties || 0 },
              { label: 'Pending Properties', value: stats.pendingProperties || 0 },
              { label: 'Rejected Properties', value: stats.rejectedProperties || 0 },
              { label: 'Total Bookings', value: stats.totalBookings || 0 },
              { label: 'Pending Verifications', value: stats.pendingVerifications || 0 },
              { label: 'New Enquiries', value: stats.newGeneralEnquiries || 0 },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-4">
                <div className="font-display text-2xl font-extrabold text-[#0f2942] tabular-nums">{s.value}</div>
                <div className="text-xs font-medium text-slate-500 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h3 className="font-display font-bold text-lg text-[#0f2942] mb-4">Recent Platform Activities</h3>
            <div className="divide-y divide-slate-100">
              {activities.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2.5">
                    <Tag color={a.type === 'property' ? 'cyan' : a.type === 'booking' ? 'blue' : 'purple'} className="uppercase !text-[10px]">
                      {a.type}
                    </Tag>
                    <span className="text-slate-700">{a.text}</span>
                  </div>
                  <span className="text-xs text-slate-400 whitespace-nowrap">{formatDate(a.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-display font-bold text-lg text-[#0f2942]">User Management</h3>
            <Input
              prefix={<Search size={14} className="text-slate-400" />}
              placeholder="Search name, email, phone..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="w-full sm:w-64"
            />
          </div>
          <Table dataSource={users} columns={userCols} rowKey="_id" scroll={{ x: 720 }} />
        </div>
      )}

      {activeTab === 'verifications' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-display font-bold text-lg text-[#0f2942] mb-4">Owner Verification Requests</h3>
          <Table dataSource={verifications} columns={verCols} rowKey="_id" scroll={{ x: 720 }} />
        </div>
      )}

      {activeTab === 'properties' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-display font-bold text-lg text-[#0f2942] mb-4">Property Listing Moderation</h3>
          <Table dataSource={properties} columns={propCols} rowKey="_id" scroll={{ x: 760 }} />
        </div>
      )}

      {activeTab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-display font-bold text-lg text-[#0f2942] mb-4">All Booking Requests</h3>
          <Table dataSource={bookings} columns={bookingCols} rowKey="_id" scroll={{ x: 720 }} />
        </div>
      )}

      {activeTab === 'enquiries' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-display font-bold text-lg text-[#0f2942] mb-4">General Enquiries</h3>
          <Table dataSource={generalEnquiries} columns={genEnqCols} rowKey="_id" scroll={{ x: 760 }} />
        </div>
      )}

      {activeTab === 'notifications' && <NotificationsPanel />}
      {activeTab === 'profile' && <ProfilePanel />}

      {/* Review Modal */}
      <Modal
        title={
          reviewModal?.type === 'owner'
            ? `Review Owner — ${reviewModal?.item?.fullName}`
            : reviewModal?.type === 'property'
            ? `Moderate Property — ${reviewModal?.item?.propertyCode}`
            : 'Update General Enquiry'
        }
        open={Boolean(reviewModal)}
        onCancel={() => setReviewModal(null)}
        footer={null}
      >
        <Form form={reviewForm} layout="vertical" onFinish={submitReview}>
          {reviewModal?.type === 'owner' && (
            <Form.Item name="status" label="Verification Decision" rules={[{ required: true }]}>
              <Select options={[{ label: 'Approve Owner', value: 'approved' }, { label: 'Reject Owner', value: 'rejected' }]} />
            </Form.Item>
          )}
          {reviewModal?.type === 'property' && (
            <Form.Item name="approvalStatus" label="Approval Decision" rules={[{ required: true }]}>
              <Select options={[{ label: 'Approve', value: 'approved' }, { label: 'Pending', value: 'pending' }, { label: 'Reject', value: 'rejected' }]} />
            </Form.Item>
          )}
          {reviewModal?.type === 'enquiry' && (
            <Form.Item name="status" label="Enquiry Status" rules={[{ required: true }]}>
              <Select options={['New', 'In Review', 'Resolved'].map((v) => ({ label: v, value: v }))} />
            </Form.Item>
          )}
          <Form.Item name="adminNotes" label="Admin Notes">
            <Input.TextArea rows={3} placeholder="Add review notes or comments..." />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={submitting}>Save Decision</Button>
        </Form>
      </Modal>
    </DashboardLayout>
  );
}
