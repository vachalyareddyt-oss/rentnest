import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Table, Tag, Button, Empty, Popconfirm, App, Spin } from 'antd';
import {
  LayoutDashboard,
  Heart,
  Mail,
  CalendarCheck,
  MessageSquare,
  Bell,
  User,
  ExternalLink,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { PropertyCard } from '../../components/property/PropertyCard';
import { ChatPanel } from '../../components/chat/ChatPanel';
import { ProfilePanel } from '../../components/common/ProfilePanel';
import { NotificationsPanel } from '../../components/common/NotificationsPanel';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { api, extractErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/format';

const STATUS_COLOR = {
  Pending: 'gold',
  Responded: 'blue',
  Accepted: 'green',
  Approved: 'green',
  Rejected: 'red',
  Cancelled: 'default',
  Completed: 'cyan',
};

export function TenantDashboard() {
  const { user } = useAuth();
  const { wishlistItems, fetchWishlist } = useWishlist();
  const { message } = App.useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const initialConv = searchParams.get('conv');

  const [enquiries, setEnquiries] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [enqRes, bookRes] = await Promise.all([
        api.get('/enquiries/tenant'),
        api.get('/bookings/tenant'),
      ]);
      setEnquiries(enqRes.data.enquiries || []);
      setBookings(bookRes.data.bookings || []);
      fetchWishlist();
    } catch (err) {
      message.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setTab = (key) => {
    const p = new URLSearchParams(searchParams);
    p.set('tab', key);
    if (key !== 'messages') p.delete('conv');
    setSearchParams(p);
  };

  const handleCancelBooking = async (id) => {
    try {
      await api.patch(`/bookings/${id}/cancel`);
      message.success('Visit request cancelled.');
      loadData();
    } catch (err) {
      message.error(extractErrorMessage(err));
    }
  };

  const pendingVisits = bookings.filter((b) => b.status === 'Pending').length;
  const approvedVisits = bookings.filter((b) => b.status === 'Approved').length;

  const navItems = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
    { key: 'wishlist', label: 'Saved Wishlist', icon: <Heart size={17} />, badge: wishlistItems.length },
    { key: 'enquiries', label: 'My Enquiries', icon: <Mail size={17} /> },
    { key: 'bookings', label: 'Visit & Bookings', icon: <CalendarCheck size={17} />, badge: pendingVisits },
    { key: 'messages', label: 'Messages', icon: <MessageSquare size={17} /> },
    { key: 'notifications', label: 'Notifications', icon: <Bell size={17} /> },
    { key: 'profile', label: 'My Profile', icon: <User size={17} /> },
  ];

  const enquiryCols = [
    {
      title: 'Property',
      render: (_, r) => (
        <Link to={`/properties/${r.property?._id}`} className="font-semibold text-[#0f2942] hover:text-teal-600">
          {r.property?.title || 'Property'}
        </Link>
      ),
    },
    { title: 'Subject', dataIndex: 'subject' },
    { title: 'Move-in', dataIndex: 'preferredMoveInDate', render: (v) => formatDate(v) },
    { title: 'Status', dataIndex: 'status', render: (v) => <Tag color={STATUS_COLOR[v] || 'default'}>{v}</Tag> },
    { title: 'Owner Reply', dataIndex: 'ownerReply', render: (v) => v || <span className="text-slate-400">Awaiting reply</span> },
  ];

  const bookingCols = [
    {
      title: 'Property',
      render: (_, r) => (
        <Link to={`/properties/${r.property?._id}`} className="font-semibold text-[#0f2942] hover:text-teal-600">
          {r.property?.title || 'Property'}
        </Link>
      ),
    },
    { title: 'Visit Date', dataIndex: 'preferredVisitDate', render: (v) => formatDate(v) },
    { title: 'Move-in Date', dataIndex: 'preferredMoveInDate', render: (v) => formatDate(v) },
    { title: 'Status', dataIndex: 'status', render: (v) => <Tag color={STATUS_COLOR[v] || 'default'}>{v}</Tag> },
    { title: 'Owner Notes', dataIndex: 'ownerNotes', render: (v) => v || '—' },
    {
      title: 'Action',
      render: (_, r) =>
        ['Pending', 'Approved'].includes(r.status) ? (
          <Popconfirm
            title="Cancel this visit request?"
            onConfirm={() => handleCancelBooking(r._id)}
          >
            <Button size="small" danger>Cancel</Button>
          </Popconfirm>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
  ];

  return (
    <DashboardLayout
      title={`Welcome, ${user?.fullName?.split(' ')[0] || 'Tenant'}`}
      subtitle="Manage saved homes, property enquiries, visit requests, and live owner chats."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setTab}
    >
      {loading && activeTab === 'overview' ? (
        <div className="py-16 text-center"><Spin size="large" /></div>
      ) : null}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Wishlist Properties', value: wishlistItems.length, color: 'text-rose-600', bg: 'bg-rose-50', icon: <Heart size={20} /> },
              { label: 'Total Enquiries', value: enquiries.length, color: 'text-[#0f2942]', bg: 'bg-slate-100', icon: <Mail size={20} /> },
              { label: 'Pending Visits', value: pendingVisits, color: 'text-amber-600', bg: 'bg-amber-50', icon: <CalendarCheck size={20} /> },
              { label: 'Approved Visits', value: approvedVisits, color: 'text-emerald-600', bg: 'bg-emerald-50', icon: <CalendarCheck size={20} /> },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                <div className={`w-10 h-10 rounded-xl ${s.bg} ${s.color} flex items-center justify-center mb-3`}>
                  {s.icon}
                </div>
                <div className="font-display text-3xl font-extrabold text-[#0f2942] tabular-nums">{s.value}</div>
                <div className="text-xs font-medium text-slate-500 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-lg text-[#0f2942]">Recent Visit Requests</h3>
              <Button size="small" onClick={() => setTab('bookings')}>View All</Button>
            </div>
            <Table
              dataSource={bookings.slice(0, 4)}
              columns={bookingCols}
              rowKey="_id"
              pagination={false}
              scroll={{ x: 640 }}
              locale={{ emptyText: <Empty description="No visit requests yet." /> }}
            />
          </div>

          {wishlistItems.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-[#0f2942]">Saved Properties</h3>
                <Button size="small" onClick={() => setTab('wishlist')}>View All</Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {wishlistItems.slice(0, 3).map((item) =>
                  item.property ? <PropertyCard key={item._id} property={item.property} /> : null
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div>
          {wishlistItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-14 text-center">
              <Empty description="Your wishlist is empty.">
                <Link to="/properties">
                  <Button type="primary" icon={<ExternalLink size={15} />}>Explore Properties</Button>
                </Link>
              </Empty>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {wishlistItems.map((item) =>
                item.property ? <PropertyCard key={item._id} property={item.property} /> : null
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'enquiries' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-display font-bold text-lg text-[#0f2942] mb-4">Enquiry History</h3>
          <Table dataSource={enquiries} columns={enquiryCols} rowKey="_id" scroll={{ x: 680 }} />
        </div>
      )}

      {activeTab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-display font-bold text-lg text-[#0f2942] mb-4">Property Visit &amp; Booking History</h3>
          <Table dataSource={bookings} columns={bookingCols} rowKey="_id" scroll={{ x: 720 }} />
        </div>
      )}

      {activeTab === 'messages' && <ChatPanel initialConversationId={initialConv} />}
      {activeTab === 'notifications' && <NotificationsPanel />}
      {activeTab === 'profile' && <ProfilePanel />}
    </DashboardLayout>
  );
}
