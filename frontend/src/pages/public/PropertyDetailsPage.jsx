import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Button,
  Modal,
  Form,
  Input,
  DatePicker,
  Tag,
  Spin,
  Alert,
  App,
  Tabs,
  Image,
} from 'antd';
import {
  MapPin,
  BedDouble,
  Sofa,
  Maximize2,
  Heart,
  MessageSquare,
  Calendar,
  Send,
  Phone,
  Mail,
  ShieldCheck,
  Box,
  ArrowLeft,
  CheckCircle2,
  Image as ImageIcon,
  Info,
  GraduationCap,
  Trees,
  Briefcase,
  Stethoscope,
  TrainFront,
  ShoppingBag,
} from 'lucide-react';
import { api, extractErrorMessage, resolveMediaUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { formatExactINR, formatINR, getDashboardPath } from '../../utils/format';
import { PropertyViewer3D } from '../../components/three/PropertyViewer3D';

export function PropertyDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { message } = App.useApp();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState(searchParams.get('view') === '3d' ? '3d' : 'gallery');
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);

  const [enquiryForm] = Form.useForm();
  const [visitForm] = Form.useForm();

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/properties/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setProperty(data.property);
        if (searchParams.get('view') === '3d' && data.property?.model3D?.available) {
          setActiveTab('3d');
        } else {
          setActiveTab('gallery');
        }
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Property not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, searchParams]);

  const requireAuthAction = (cb) => {
    if (!isAuthenticated) {
      message.info('Please log in to continue.');
      navigate('/login', { state: { from: `/properties/${id}` } });
      return;
    }
    cb();
  };

  const handleOpenChat = () =>
    requireAuthAction(async () => {
      if (property.owner?._id === user?._id) {
        message.info('You are the owner of this property.');
        return;
      }
      setChatLoading(true);
      try {
        const { data } = await api.post('/chat/conversations', { propertyId: property._id });
        navigate(`${getDashboardPath(user.role)}?tab=messages&conv=${data.conversation._id}`);
      } catch (err) {
        message.error(extractErrorMessage(err));
      } finally {
        setChatLoading(false);
      }
    });

  const handleEnquirySubmit = async (values) => {
    setSubmitting(true);
    try {
      await api.post('/enquiries', {
        propertyId: property._id,
        ...values,
        preferredMoveInDate: values.preferredMoveInDate?.toISOString(),
      });
      message.success('Rental enquiry sent to property owner!');
      setEnquiryOpen(false);
      enquiryForm.resetFields();
    } catch (err) {
      message.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVisitSubmit = async (values) => {
    setSubmitting(true);
    try {
      await api.post('/bookings', {
        propertyId: property._id,
        ...values,
        preferredVisitDate: values.preferredVisitDate?.toISOString(),
        preferredMoveInDate: values.preferredMoveInDate?.toISOString(),
      });
      message.success('Property visit request submitted!');
      setVisitOpen(false);
      visitForm.resetFields();
    } catch (err) {
      message.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spin size="large" tip="Loading property details..." />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <Alert
          type="error"
          showIcon
          message="Could not load property"
          description={error || 'Listing may have been removed.'}
          action={<Link to="/properties"><Button>Back to Properties</Button></Link>}
        />
      </div>
    );
  }

  const saved = isWishlisted(property._id);
  const images = property.images?.length ? property.images : [{ url: '/images/apartment-ext-1.jpg', caption: property.title }];
  const has3D = Boolean(property.model3D?.available && property.model3D?.url);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/properties"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0f2942] mb-5"
      >
        <ArrowLeft size={16} /> Back to Properties
      </Link>

      {property.isDemoData && (
        <Alert
          type="info"
          showIcon
          icon={<Info size={16} />}
          className="mb-5 !rounded-xl"
          message="Demonstration Listing — Sample owners, addresses, pricing, verification, and availability shown here are for demonstration purposes only."
        />
      )}

      {/* Title Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Tag color={property.listingType === 'sale' ? '#0f2942' : '#0d9488'} className="!font-bold !m-0">
              {property.listingType === 'sale' ? 'FOR SALE' : 'FOR RENT'}
            </Tag>
            <Tag color="cyan" className="!m-0">{property.category}</Tag>
            <Tag color={property.availability === 'Available' ? 'green' : 'orange'} className="!m-0">
              {property.availability}
            </Tag>
            {has3D && (
              <Tag color="geekblue" icon={<Box size={11} className="inline mr-1" />} className="!m-0">
                3D Model Available
              </Tag>
            )}
            <span className="text-xs font-mono text-slate-400">ID: {property.propertyCode}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0f2942]">
            {property.title}
          </h1>
          <div className="flex items-center gap-1.5 text-slate-600 text-sm mt-2">
            <MapPin size={16} className="text-teal-600 shrink-0" />
            <span>
              {property.address}, {property.locality}, {property.city}, {property.state}{' '}
              {property.pincode}
            </span>
          </div>
        </div>

        <div className="text-left lg:text-right shrink-0">
          <div className="text-xs uppercase font-semibold text-slate-400">
            {property.listingType === 'sale' ? 'Sale Price' : 'Monthly Rent'}
          </div>
          <div className="font-display text-3xl font-extrabold text-[#0f2942] tabular-nums">
            {property.listingType === 'sale'
              ? formatINR(property.salePrice)
              : `${formatExactINR(property.rentAmount)}/mo`}
          </div>
          {property.listingType === 'rent' && (
            <div className="text-xs text-slate-500 mt-0.5">
              Deposit: {formatExactINR(property.securityDeposit)} • Maint:{' '}
              {formatExactINR(property.maintenanceCharges)}/mo
            </div>
          )}
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* Left: Media + Details */}
        <div className="lg:col-span-8 space-y-6">
          {/* Gallery / 3D Switcher */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              tabBarExtraContent={
                has3D && activeTab !== '3d' ? (
                  <Button
                    type="primary"
                    size="small"
                    icon={<Box size={14} />}
                    onClick={() => setActiveTab('3d')}
                    className="!bg-[#0f2942]"
                  >
                    Explore in 3D
                  </Button>
                ) : null
              }
              items={[
                {
                  key: 'gallery',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <ImageIcon size={15} /> Photo Gallery ({images.length})
                    </span>
                  ),
                  children: (
                    <Image.PreviewGroup>
                      <div className="space-y-3">
                        <div className="aspect-[16/10] rounded-xl overflow-hidden bg-slate-100">
                          <Image
                            src={resolveMediaUrl(images[0].url)}
                            alt={images[0].caption || property.title}
                            width="100%"
                            height="100%"
                            style={{ objectFit: 'cover' }}
                          />
                        </div>
                        {images.length > 1 && (
                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                            {images.slice(1).map((img, i) => (
                              <div key={i} className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100">
                                <Image
                                  src={resolveMediaUrl(img.url)}
                                  alt={img.caption || `View ${i + 2}`}
                                  width="100%"
                                  height="100%"
                                  style={{ objectFit: 'cover' }}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </Image.PreviewGroup>
                  ),
                },
                ...(has3D
                  ? [
                      {
                        key: '3d',
                        label: (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-teal-700">
                            <Box size={15} /> Explore in 360° 3D
                          </span>
                        ),
                        children: (
                          <PropertyViewer3D
                            modelUrl={property.model3D.url}
                            label={property.model3D.label || '360° Interactive 3D Property View'}
                            fallbackImage={images[0].url}
                            isArchitecturalPreview={Boolean(property.model3D.isArchitecturalPreview)}
                          />
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </div>

          {/* Quick Spec Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { icon: <BedDouble size={18} />, label: 'Configuration', value: property.bhk || 'N/A' },
              { icon: <Sofa size={18} />, label: 'Furnishing', value: property.furnishing },
              { icon: <Maximize2 size={18} />, label: 'Carpet Area', value: `${property.carpetArea} ${property.areaUnit}` },
              { icon: <ShieldCheck size={18} />, label: 'Status', value: property.availability },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-4">
                <div className="text-teal-600 mb-2">{s.icon}</div>
                <div className="text-xs text-slate-400">{s.label}</div>
                <div className="font-display font-bold text-[#0f2942] text-sm sm:text-base mt-0.5">
                  {s.value}
                </div>
              </div>
            ))}
          </div>

          {/* Description */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-display text-xl font-bold text-[#0f2942] mb-3">
              About This Property
            </h2>
            <p className="text-slate-600 leading-relaxed whitespace-pre-line">
              {property.description}
            </p>
          </div>

          {/* Pricing Breakdown */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-display text-xl font-bold text-[#0f2942] mb-4">
              Pricing &amp; Charges
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-xs text-slate-500">
                  {property.listingType === 'sale' ? 'Sale Price' : 'Monthly Rent'}
                </div>
                <div className="font-display font-extrabold text-xl text-[#0f2942] mt-1">
                  {property.listingType === 'sale'
                    ? formatINR(property.salePrice)
                    : formatExactINR(property.rentAmount)}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-xs text-slate-500">Security Deposit</div>
                <div className="font-display font-extrabold text-xl text-[#0f2942] mt-1">
                  {property.securityDeposit ? formatExactINR(property.securityDeposit) : 'N/A'}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-xs text-slate-500">Maintenance Charges</div>
                <div className="font-display font-extrabold text-xl text-[#0f2942] mt-1">
                  {property.maintenanceCharges ? `${formatExactINR(property.maintenanceCharges)}/mo` : 'Included / Nil'}
                </div>
              </div>
            </div>
          </div>

          {/* Amenities */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-display text-xl font-bold text-[#0f2942] mb-4">
              Amenities &amp; Features
            </h2>
            {property.amenities?.length ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {property.amenities.map((a) => (
                  <div
                    key={a}
                    className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5"
                  >
                    <CheckCircle2 size={16} className="text-teal-600 shrink-0" />
                    <span>{a}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">No specific amenities listed.</p>
            )}
          </div>

          {/* Family & Neighborhood Advantages */}
          {property.nearbyAdvantages?.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0f2942]">
                    Family &amp; Neighborhood Advantages
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Schools, parks, offices, hospitals, transit, and daily essentials nearby
                  </p>
                </div>
                {property.isDemoData && (
                  <span className="text-[11px] font-medium text-slate-400">
                    Approximate demo distances
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {property.nearbyAdvantages.map((item, idx) => {
                  const metaMap = {
                    School: { icon: <GraduationCap size={18} />, bg: 'bg-sky-50 text-sky-700' },
                    College: { icon: <GraduationCap size={18} />, bg: 'bg-blue-50 text-blue-700' },
                    Park: { icon: <Trees size={18} />, bg: 'bg-emerald-50 text-emerald-700' },
                    'Office / IT Park': { icon: <Briefcase size={18} />, bg: 'bg-indigo-50 text-indigo-700' },
                    Hospital: { icon: <Stethoscope size={18} />, bg: 'bg-rose-50 text-rose-700' },
                    'Metro / Transit': { icon: <TrainFront size={18} />, bg: 'bg-teal-50 text-teal-700' },
                    Supermarket: { icon: <ShoppingBag size={18} />, bg: 'bg-amber-50 text-amber-700' },
                  };
                  const m = metaMap[item.type] || { icon: <MapPin size={18} />, bg: 'bg-slate-100 text-slate-700' };
                  return (
                    <div
                      key={`${item.type}-${idx}`}
                      className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${m.bg}`}>
                        {m.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                          {item.type}
                        </div>
                        <div className="font-semibold text-sm text-[#0f2942] truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-teal-700 font-medium mt-0.5">
                          {item.distance}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Actions & Owner Card */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm sticky top-20 space-y-4">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-12 h-12 rounded-full bg-[#0f2942] text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
                {(property.contactName || property.owner?.fullName || 'O').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-[#0f2942] truncate">
                  {property.contactName || property.owner?.fullName}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-teal-700 font-medium">
                  <ShieldCheck size={13} />
                  {property.owner?.ownerVerification?.status === 'approved'
                    ? property.isDemoData
                      ? 'Demo Verified Owner'
                      : 'Verified Owner'
                    : 'Property Owner'}
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <Phone size={15} className="text-teal-600" />
                <span>{property.contactPhone || property.owner?.phone || 'Available via enquiry'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail size={15} className="text-teal-600" />
                <span className="truncate">{property.contactEmail || property.owner?.email}</span>
              </div>
            </div>

            <div className="pt-2 space-y-2.5">
              <Button
                type="primary"
                block
                size="large"
                icon={<Calendar size={16} />}
                onClick={() =>
                  requireAuthAction(() => {
                    visitForm.setFieldsValue({
                      tenantName: user?.fullName,
                      tenantEmail: user?.email,
                      contactNumber: user?.phone,
                    });
                    setVisitOpen(true);
                  })
                }
                className="!bg-[#0d9488] hover:!bg-[#0f766e]"
              >
                Request Property Visit
              </Button>

              <Button
                block
                size="large"
                icon={<Send size={16} />}
                onClick={() =>
                  requireAuthAction(() => {
                    enquiryForm.setFieldsValue({
                      tenantName: user?.fullName,
                      email: user?.email,
                      phone: user?.phone,
                      subject: `Enquiry for ${property.title}`,
                    });
                    setEnquiryOpen(true);
                  })
                }
              >
                Send Enquiry
              </Button>

              <Button
                block
                size="large"
                icon={<MessageSquare size={16} />}
                loading={chatLoading}
                onClick={handleOpenChat}
                className="!border-[#0f2942] !text-[#0f2942] hover:!bg-[#0f2942] hover:!text-white"
              >
                Chat with Owner
              </Button>

              <Button
                block
                size="large"
                icon={<Heart size={16} fill={saved ? 'currentColor' : 'none'} />}
                onClick={() => toggleWishlist(property._id)}
                className={saved ? '!border-rose-400 !text-rose-600 !bg-rose-50' : ''}
              >
                {saved ? 'Saved in Wishlist' : 'Add to Wishlist'}
              </Button>

              {has3D && (
                <Button
                  block
                  size="large"
                  type="dashed"
                  icon={<Box size={16} />}
                  onClick={() => {
                    setActiveTab('3d');
                    window.scrollTo({ top: 140, behavior: 'smooth' });
                  }}
                >
                  Explore in 3D
                </Button>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Send Enquiry Modal */}
      <Modal
        title={`Send Enquiry — ${property.propertyCode}`}
        open={enquiryOpen}
        onCancel={() => setEnquiryOpen(false)}
        footer={null}
      >
        <Form form={enquiryForm} layout="vertical" onFinish={handleEnquirySubmit}>
          <Form.Item name="tenantName" label="Your Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="phone" label="Phone Number" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </div>
          <Form.Item name="subject" label="Subject" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="preferredMoveInDate" label="Preferred Move-in Date">
            <DatePicker className="w-full" />
          </Form.Item>
          <Form.Item name="message" label="Message" rules={[{ required: true, min: 5 }]}>
            <Input.TextArea rows={3} placeholder="Ask about availability, rent terms, parking, etc." />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={submitting}>
            Send Enquiry
          </Button>
        </Form>
      </Modal>

      {/* Request Visit Modal */}
      <Modal
        title={`Request Property Visit — ${property.propertyCode}`}
        open={visitOpen}
        onCancel={() => setVisitOpen(false)}
        footer={null}
      >
        <Form form={visitForm} layout="vertical" onFinish={handleVisitSubmit}>
          <Form.Item name="tenantName" label="Full Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <Form.Item name="tenantEmail" label="Email" rules={[{ required: true, type: 'email' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="contactNumber" label="Contact Number" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <Form.Item name="preferredVisitDate" label="Preferred Visit Date" rules={[{ required: true }]}>
              <DatePicker className="w-full" />
            </Form.Item>
            <Form.Item name="preferredMoveInDate" label="Preferred Move-in Date">
              <DatePicker className="w-full" />
            </Form.Item>
          </div>
          <Form.Item name="message" label="Additional Message">
            <Input.TextArea rows={3} placeholder="Preferred time slot or questions..." />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={submitting}>
            Submit Visit Request
          </Button>
        </Form>
      </Modal>
    </div>
  );
}
