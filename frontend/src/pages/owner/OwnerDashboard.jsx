import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Table,
  Tag,
  Button,
  Alert,
  Modal,
  Form,
  Input,
  Select,
  Popconfirm,
  Card,
  App,
} from 'antd';
import {
  LayoutDashboard,
  ShieldCheck,
  Building2,
  PlusCircle,
  Mail,
  CalendarCheck,
  MessageSquare,
  Bell,
  User,
  Trash2,
  Edit3,
  Box,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { PropertyForm } from '../../components/forms/PropertyForm';
import { ChatPanel } from '../../components/chat/ChatPanel';
import { ProfilePanel } from '../../components/common/ProfilePanel';
import { NotificationsPanel } from '../../components/common/NotificationsPanel';
import { useAuth } from '../../context/AuthContext';
import { api, extractErrorMessage, resolveMediaUrl } from '../../services/api';
import { formatDate, formatPriceLabel } from '../../utils/format';

const APPROVAL_TAG = {
  approved: { color: 'green', label: 'Approved' },
  pending: { color: 'gold', label: 'Pending Review' },
  rejected: { color: 'red', label: 'Rejected' },
};

const STATUS_TAG = {
  Pending: 'gold',
  Responded: 'blue',
  Accepted: 'green',
  Approved: 'green',
  Rejected: 'red',
  Cancelled: 'default',
  Completed: 'cyan',
};

export function OwnerDashboard() {
  const { user, refreshUser } = useAuth();
  const { message } = App.useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const initialConv = searchParams.get('conv');

  const [stats, setStats] = useState({});
  const [properties, setProperties] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [editingProperty, setEditingProperty] = useState(null);
  const [replyModal, setReplyModal] = useState(null);
  const [bookingModal, setBookingModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [verifyForm] = Form.useForm();
  const [replyForm] = Form.useForm();
  const [bookingForm] = Form.useForm();

  const loadAll = useCallback(async () => {
    try {
      const [statsRes, propRes, enqRes, bookRes] = await Promise.all([
        api.get('/owner/dashboard-stats'),
        api.get('/properties/owner/my-properties'),
        api.get('/enquiries/owner'),
        api.get('/bookings/owner'),
      ]);
      setStats(statsRes.data.stats || {});
      setProperties(propRes.data.properties || []);
      setEnquiries(enqRes.data.enquiries || []);
      setBookings(bookRes.data.bookings || []);
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const setTab = (key) => {
    const p = new URLSearchParams(searchParams);
    p.set('tab', key);
    setSearchParams(p);
  };

  const verificationStatus = user?.ownerVerification?.status || 'none';
  const isVerified = verificationStatus === 'approved' || user?.role === 'admin';

  const handleSubmitVerification = async (values) => {
    setSubmitting(true);
    try {
      await api.post('/owner/verification', values);
      message.success('Verification details submitted for admin review!');
      await refreshUser();
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAvailabilityChange = async (id, availability) => {
    try {
      await api.patch(`/properties/${id}/availability`, { availability });
      message.success(`Availability updated to ${availability}`);
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
  };

  const handleDeleteProperty = async (id) => {
    try {
      await api.delete(`/properties/${id}`);
      message.success('Property deleted.');
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
  };

  const handleReplyEnquiry = async (values) => {
    setSubmitting(true);
    try {
      await api.patch(`/enquiries/${replyModal._id}/status`, values);
      message.success('Enquiry updated.');
      setReplyModal(null);
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateBooking = async (values) => {
    setSubmitting(true);
    try {
      await api.patch(`/bookings/${bookingModal._id}/status`, values);
      message.success(`Booking marked as ${values.status}.`);
      setBookingModal(null);
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const navItems = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
    { key: 'verification', label: 'Owner Verification', icon: <ShieldCheck size={17} /> },
    { key: 'properties', label: 'My Properties', icon: <Building2 size={17} />, badge: properties.length },
    { key: 'add-property', label: 'Add Property', icon: <PlusCircle size={17} /> },
    { key: 'enquiries', label: 'Tenant Enquiries', icon: <Mail size={17} />, badge: enquiries.filter((e) => e.status === 'Pending').length },
    { key: 'bookings', label: 'Visit Requests', icon: <CalendarCheck size={17} />, badge: stats.pendingRequests || 0 },
    { key: 'messages', label: 'Messages', icon: <MessageSquare size={17} />, badge: stats.unreadMessages || 0 },
    { key: 'notifications', label: 'Notifications', icon: <Bell size={17} /> },
    { key: 'profile', label: 'My Profile', icon: <User size={17} /> },
  ];

  const propCols = [
    {
      title: 'Property',
      render: (_, r) => (
        <div className="flex items-center gap-3">
          <img
            src={resolveMediaUrl(r.images?.[0]?.url)}
            alt=""
            className="w-12 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
          />
          <div>
            <Link to={`/properties/${r._id}`} className="font-semibold text-[#0f2942] hover:text-teal-600 line-clamp-1">
              {r.title}
            </Link>
            <div className="text-xs text-slate-400">
              {r.propertyCode} • {r.city} {r.model3D?.available && <Tag color="cyan" className="!ml-1 !text-[10px]"><Box size={10} className="inline mr-0.5" />3D</Tag>}
            </div>
          </div>
        </div>
      ),
    },
    { title: 'Price', render: (_, r) => <span className="font-semibold tabular-nums">{formatPriceLabel(r)}</span> },
    {
      title: 'Approval',
      dataIndex: 'approvalStatus',
      render: (v) => <Tag color={APPROVAL_TAG[v]?.color}>{APPROVAL_TAG[v]?.label || v}</Tag>,
    },
    {
      title: 'Availability',
      dataIndex: 'availability',
      render: (v, r) => (
        <Select
          size="small"
          value={v}
          className="w-28"
          onChange={(val) => handleAvailabilityChange(r._id, val)}
          options={['Available', 'Rented', 'Sold', 'Unavailable'].map((o) => ({ label: o, value: o }))}
        />
      ),
    },
    {
      title: 'Actions',
      render: (_, r) => (
        <div className="flex gap-1.5">
          <Button size="small" icon={<Edit3 size={13} />} onClick={() => setEditingProperty(r)}>
            Edit
          </Button>
          <Popconfirm title="Delete this property listing?" onConfirm={() => handleDeleteProperty(r._id)}>
            <Button size="small" danger icon={<Trash2 size={13} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  const enquiryCols = [
    { title: 'Property', render: (_, r) => <span className="font-semibold text-[#0f2942]">{r.property?.title}</span> },
    { title: 'Tenant', render: (_, r) => <div><div className="font-medium">{r.tenantName}</div><div className="text-xs text-slate-400">{r.phone}</div></div> },
    { title: 'Subject & Message', render: (_, r) => <div><div className="font-semibold text-xs">{r.subject}</div><div className="text-xs text-slate-500 line-clamp-2">{r.message}</div></div> },
    { title: 'Status', dataIndex: 'status', render: (v) => <Tag color={STATUS_TAG[v]}>{v}</Tag> },
    {
      title: 'Action',
      render: (_, r) => (
        <Button
          size="small"
          type="primary"
          onClick={() => {
            setReplyModal(r);
            replyForm.setFieldsValue({ status: r.status === 'Pending' ? 'Responded' : r.status, ownerReply: r.ownerReply });
          }}
        >
          Respond
        </Button>
      ),
    },
  ];

  const bookingCols = [
    { title: 'Property', render: (_, r) => <span className="font-semibold text-[#0f2942]">{r.property?.title}</span> },
    { title: 'Tenant', render: (_, r) => <div><div className="font-medium">{r.tenantName}</div><div className="text-xs text-slate-400">{r.contactNumber}</div></div> },
    { title: 'Visit Date', dataIndex: 'preferredVisitDate', render: (v) => formatDate(v) },
    { title: 'Status', dataIndex: 'status', render: (v) => <Tag color={STATUS_TAG[v]}>{v}</Tag> },
    {
      title: 'Action',
      render: (_, r) => (
        <Button
          size="small"
          onClick={() => {
            setBookingModal(r);
            bookingForm.setFieldsValue({ status: r.status === 'Pending' ? 'Approved' : r.status, ownerNotes: r.ownerNotes });
          }}
        >
          Manage
        </Button>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Property Owner Dashboard"
      subtitle="Manage listings, verification, 3D model uploads, enquiries, visits, and live tenant chats."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setTab}
    >
      {/* Persistent Verification Banner */}
      {!isVerified && (
        <Alert
          type={verificationStatus === 'pending' ? 'warning' : 'error'}
          showIcon
          className="mb-6 !rounded-xl"
          message={
            verificationStatus === 'pending'
              ? 'Owner Verification Pending — You can browse your dashboard while an admin reviews your documents.'
              : 'Owner Verification Required — Complete verification before publishing public property listings.'
          }
          action={
            activeTab !== 'verification' && (
              <Button size="small" type="primary" onClick={() => setTab('verification')}>
                {verificationStatus === 'pending' ? 'View Status' : 'Verify Now'}
              </Button>
            )
          }
        />
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Properties', value: stats.totalProperties || 0 },
              { label: 'Approved Listings', value: stats.approvedProperties || 0 },
              { label: 'Pending Review', value: stats.pendingProperties || 0 },
              { label: 'Rejected Listings', value: stats.rejectedProperties || 0 },
              { label: 'Total Enquiries', value: stats.totalEnquiries || 0 },
              { label: 'Pending Visits', value: stats.pendingRequests || 0 },
              { label: 'Approved Visits', value: stats.approvedRequests || 0 },
              { label: 'Unread Messages', value: stats.unreadMessages || 0 },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="font-display text-3xl font-extrabold text-[#0f2942] tabular-nums">{s.value}</div>
                <div className="text-xs font-medium text-slate-500 mt-1">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-lg text-[#0f2942]">Recent Visit Requests</h3>
              <Button size="small" onClick={() => setTab('bookings')}>Manage All</Button>
            </div>
            <Table dataSource={bookings.slice(0, 5)} columns={bookingCols} rowKey="_id" pagination={false} scroll={{ x: 640 }} />
          </div>
        </div>
      )}

      {activeTab === 'verification' && (
        <Card title="Owner Verification Status" className="!rounded-2xl !border-slate-200 max-w-2xl">
          <div className="mb-5 flex items-center gap-3">
            <span className="text-sm font-medium text-slate-600">Current Status:</span>
            <Tag
              color={
                verificationStatus === 'approved'
                  ? 'green'
                  : verificationStatus === 'pending'
                  ? 'gold'
                  : verificationStatus === 'rejected'
                  ? 'red'
                  : 'default'
              }
              className="!text-sm !px-3 !py-0.5 uppercase font-bold"
            >
              {verificationStatus}
            </Tag>
          </div>
          {user?.ownerVerification?.adminNotes && (
            <Alert type="info" showIcon className="mb-4" message={`Admin Notes: ${user.ownerVerification.adminNotes}`} />
          )}

          <Form
            form={verifyForm}
            layout="vertical"
            initialValues={user?.ownerVerification || {}}
            onFinish={handleSubmitVerification}
          >
            <Form.Item name="idProofType" label="ID Proof Type" rules={[{ required: true }]}>
              <Select
                options={['Aadhaar Card', 'PAN Card', 'Passport', 'Driving License'].map((v) => ({
                  label: v,
                  value: v,
                }))}
              />
            </Form.Item>
            <Form.Item name="idProofNumber" label="ID Proof Reference Number (masked/demo OK)" rules={[{ required: true }]}>
              <Input placeholder="e.g., XXXX-XXXX-1234" />
            </Form.Item>
            <Form.Item name="address" label="Owner Residential / Office Address" rules={[{ required: true }]}>
              <Input.TextArea rows={2} />
            </Form.Item>
            <Form.Item name="ownershipNotes" label="Ownership / Portfolio Notes">
              <Input.TextArea rows={2} placeholder="Brief note about properties you intend to list..." />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={submitting}>
              {verificationStatus === 'none' ? 'Submit Verification Request' : 'Update & Resubmit Verification'}
            </Button>
          </Form>
        </Card>
      )}

      {activeTab === 'properties' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-display font-bold text-lg text-[#0f2942]">My Property Listings</h3>
            <Button type="primary" icon={<PlusCircle size={15} />} onClick={() => setTab('add-property')}>
              Add New Property
            </Button>
          </div>
          <Table dataSource={properties} columns={propCols} rowKey="_id" scroll={{ x: 760 }} />
        </div>
      )}

      {activeTab === 'add-property' && (
        <Card title="Add New Property Listing" className="!rounded-2xl !border-slate-200">
          {!isVerified ? (
            <Alert
              type="warning"
              showIcon
              message="Please complete owner verification before adding listings."
              action={<Button onClick={() => setTab('verification')}>Go to Verification</Button>}
            />
          ) : (
            <PropertyForm
              onSuccess={() => {
                loadAll();
                setTab('properties');
              }}
            />
          )}
        </Card>
      )}

      {activeTab === 'enquiries' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-display font-bold text-lg text-[#0f2942] mb-4">Tenant Enquiries</h3>
          <Table dataSource={enquiries} columns={enquiryCols} rowKey="_id" scroll={{ x: 720 }} />
        </div>
      )}

      {activeTab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-display font-bold text-lg text-[#0f2942] mb-4">Property Visit &amp; Booking Requests</h3>
          <Table dataSource={bookings} columns={bookingCols} rowKey="_id" scroll={{ x: 720 }} />
        </div>
      )}

      {activeTab === 'messages' && <ChatPanel initialConversationId={initialConv} />}
      {activeTab === 'notifications' && <NotificationsPanel />}
      {activeTab === 'profile' && <ProfilePanel />}

      {/* Edit Property Modal */}
      <Modal
        title={`Edit Property — ${editingProperty?.propertyCode}`}
        open={Boolean(editingProperty)}
        onCancel={() => setEditingProperty(null)}
        footer={null}
        width={820}
        destroyOnClose
      >
        {editingProperty && (
          <PropertyForm
            initialProperty={editingProperty}
            onSuccess={() => {
              setEditingProperty(null);
              loadAll();
            }}
            onCancel={() => setEditingProperty(null)}
          />
        )}
      </Modal>

      {/* Enquiry Reply Modal */}
      <Modal title="Respond to Tenant Enquiry" open={Boolean(replyModal)} onCancel={() => setReplyModal(null)} footer={null}>
        <Form form={replyForm} layout="vertical" onFinish={handleReplyEnquiry}>
          <Form.Item name="status" label="Enquiry Status" rules={[{ required: true }]}>
            <Select options={['Pending', 'Responded', 'Accepted', 'Rejected'].map((v) => ({ label: v, value: v }))} />
          </Form.Item>
          <Form.Item name="ownerReply" label="Your Response">
            <Input.TextArea rows={3} placeholder="Share visit timings, terms, or answers..." />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={submitting}>Save Response</Button>
        </Form>
      </Modal>

      {/* Manage Booking Modal */}
      <Modal title="Manage Visit Request" open={Boolean(bookingModal)} onCancel={() => setBookingModal(null)} footer={null}>
        <Form form={bookingForm} layout="vertical" onFinish={handleUpdateBooking}>
          <Form.Item name="status" label="Booking Status" rules={[{ required: true }]}>
            <Select options={['Pending', 'Approved', 'Rejected', 'Cancelled', 'Completed'].map((v) => ({ label: v, value: v }))} />
          </Form.Item>
          <Form.Item name="ownerNotes" label="Notes for Tenant">
            <Input.TextArea rows={3} placeholder="Entry instructions, time slot confirmation, etc." />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={submitting}>Update Booking</Button>
        </Form>
      </Modal>
    </DashboardLayout>
  );
}
