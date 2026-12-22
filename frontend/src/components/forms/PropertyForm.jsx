import React, { useState, useEffect } from 'react';
import { Form, Input, InputNumber, Select, Button, Upload, App, Divider, Alert } from 'antd';
import { Upload as UploadIcon, Box } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const CATEGORIES = [
  'Residential',
  'Apartment',
  'Independent House',
  'Villa',
  'Studio Apartment',
  'PG Accommodation',
  'Commercial',
  'Land & Plots',
];

const AMENITY_SUGGESTIONS = [
  '24x7 Water Supply',
  'Power Backup',
  'Lift',
  'Car Parking',
  'Two-Wheeler Parking',
  'CCTV Security',
  'Security Guard',
  'Balcony',
  'Gym',
  'Swimming Pool',
  'Clubhouse',
  'Garden',
  'Wi-Fi Ready',
  'AC',
  'Modular Kitchen',
  'Pet Friendly',
  'Laundry',
  'Meals Available',
  'Solar Water Heater',
  'Terrace',
];

export function PropertyForm({ initialProperty = null, onSuccess, onCancel }) {
  const { user } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [listingType, setListingType] = useState(initialProperty?.listingType || 'rent');
  const [imageFiles, setImageFiles] = useState([]);
  const [modelFile, setModelFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialProperty) {
      form.setFieldsValue({
        ...initialProperty,
        amenities: initialProperty.amenities || [],
        nearbyAdvantages: initialProperty.nearbyAdvantages || [],
      });
      setListingType(initialProperty.listingType || 'rent');
    } else {
      form.resetFields();
      form.setFieldsValue({
        listingType: 'rent',
        category: 'Apartment',
        bhk: '2 BHK',
        furnishing: 'Semi-Furnished',
        areaUnit: 'sq.ft',
        availability: 'Available',
        contactName: user?.fullName || '',
        contactPhone: user?.phone || '',
        contactEmail: user?.email || '',
        nearbyAdvantages: [
          { type: 'School', name: '', distance: '' },
          { type: 'Park', name: '', distance: '' },
          { type: 'Office / IT Park', name: '', distance: '' },
        ],
      });
    }
  }, [initialProperty, form, user]);

  const handleSubmit = async (values) => {
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(values).forEach(([k, v]) => {
        if (v === undefined || v === null) return;
        if (k === 'amenities' || k === 'nearbyAdvantages') {
          fd.append(k, JSON.stringify(v));
        } else {
          fd.append(k, String(v));
        }
      });

      imageFiles.forEach((file) => fd.append('images', file));
      if (modelFile) fd.append('model3D', modelFile);

      if (initialProperty) {
        const { data } = await api.put(`/properties/${initialProperty._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        message.success(data.message || 'Property updated!');
      } else {
        const { data } = await api.post('/properties', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        message.success(data.message || 'Property submitted!');
      }
      setImageFiles([]);
      setModelFile(null);
      onSuccess?.();
    } catch (err) {
      message.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Form form={form} layout="vertical" onFinish={handleSubmit}>
      {!initialProperty && (
        <Alert
          type="info"
          showIcon
          className="mb-5"
          message="Owner listings undergo administrator review before appearing publicly."
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
        <Form.Item
          name="title"
          label="Property Title"
          rules={[{ required: true, message: 'Enter property title' }]}
          className="md:col-span-2"
        >
          <Input placeholder="e.g., Spacious 2BHK Flat Near Metro Station" />
        </Form.Item>

        <Form.Item
          name="description"
          label="Property Description"
          rules={[{ required: true, message: 'Enter property description' }]}
          className="md:col-span-2"
        >
          <Input.TextArea rows={3} placeholder="Describe layout, nearby schools/metro, sunlight, water supply, etc." />
        </Form.Item>

        <Form.Item name="category" label="Property Category" rules={[{ required: true }]}>
          <Select options={CATEGORIES.map((c) => ({ label: c, value: c }))} />
        </Form.Item>

        <Form.Item name="listingType" label="Listing Type" rules={[{ required: true }]}>
          <Select
            onChange={setListingType}
            options={[
              { label: 'For Rent', value: 'rent' },
              { label: 'For Sale', value: 'sale' },
            ]}
          />
        </Form.Item>

        <Form.Item name="bhk" label="BHK Configuration">
          <Select
            options={['Studio', '1 BHK', '2 BHK', '3 BHK', '4+ BHK', 'N/A'].map((v) => ({
              label: v,
              value: v,
            }))}
          />
        </Form.Item>

        <Form.Item name="furnishing" label="Furnishing Status">
          <Select
            options={['Unfurnished', 'Semi-Furnished', 'Furnished'].map((v) => ({
              label: v,
              value: v,
            }))}
          />
        </Form.Item>

        <Form.Item name="carpetArea" label="Carpet Area" rules={[{ required: true }]}>
          <InputNumber min={50} className="!w-full" placeholder="e.g., 950" />
        </Form.Item>

        <Form.Item name="areaUnit" label="Area Unit">
          <Select options={['sq.ft', 'sq.yd', 'sq.m'].map((v) => ({ label: v, value: v }))} />
        </Form.Item>

        {listingType === 'rent' ? (
          <>
            <Form.Item name="rentAmount" label="Monthly Rent (₹)" rules={[{ required: true }]}>
              <InputNumber min={1000} className="!w-full" placeholder="e.g., 14500" />
            </Form.Item>
            <Form.Item name="securityDeposit" label="Security Deposit (₹)">
              <InputNumber min={0} className="!w-full" placeholder="e.g., 40000" />
            </Form.Item>
          </>
        ) : (
          <Form.Item name="salePrice" label="Sale Price (₹)" rules={[{ required: true }]}>
            <InputNumber min={50000} className="!w-full" placeholder="e.g., 5500000" />
          </Form.Item>
        )}

        <Form.Item name="maintenanceCharges" label="Monthly Maintenance (₹)">
          <InputNumber min={0} className="!w-full" placeholder="e.g., 1200" />
        </Form.Item>

        <Form.Item name="availability" label="Availability">
          <Select
            options={['Available', 'Rented', 'Sold', 'Unavailable'].map((v) => ({
              label: v,
              value: v,
            }))}
          />
        </Form.Item>
      </div>

      <Divider orientation="left">Location Details</Divider>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
        <Form.Item name="address" label="Complete Address" rules={[{ required: true }]} className="md:col-span-2">
          <Input placeholder="Door/Plot No., Street, Landmark" />
        </Form.Item>
        <Form.Item name="locality" label="Locality / Area" rules={[{ required: true }]}>
          <Input placeholder="e.g., Indiranagar" />
        </Form.Item>
        <Form.Item name="city" label="City" rules={[{ required: true }]}>
          <Input placeholder="e.g., Bengaluru" />
        </Form.Item>
        <Form.Item name="state" label="State" rules={[{ required: true }]}>
          <Input placeholder="e.g., Karnataka" />
        </Form.Item>
        <Form.Item name="pincode" label="Pincode">
          <Input placeholder="e.g., 560038" />
        </Form.Item>
      </div>

      <Divider orientation="left">Amenities &amp; Contact</Divider>
      <Form.Item name="amenities" label="Amenities (select or type custom)">
        <Select
          mode="tags"
          placeholder="Select amenities"
          options={AMENITY_SUGGESTIONS.map((a) => ({ label: a, value: a }))}
        />
      </Form.Item>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4">
        <Form.Item name="contactName" label="Contact Name">
          <Input />
        </Form.Item>
        <Form.Item name="contactPhone" label="Contact Phone">
          <Input />
        </Form.Item>
        <Form.Item name="contactEmail" label="Contact Email">
          <Input />
        </Form.Item>
      </div>

      <Divider orientation="left">Family &amp; Neighborhood Advantages</Divider>
      <Form.List name="nearbyAdvantages">
        {(fields, { add, remove }) => (
          <div className="space-y-2 mb-4">
            {fields.map(({ key, name, ...restField }) => (
              <div key={key} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                <Form.Item {...restField} name={[name, 'type']} className="sm:col-span-3 !mb-0">
                  <Select
                    placeholder="Type"
                    options={[
                      'School',
                      'Park',
                      'Office / IT Park',
                      'Hospital',
                      'Metro / Transit',
                      'Supermarket',
                      'College',
                    ].map((t) => ({ label: t, value: t }))}
                  />
                </Form.Item>
                <Form.Item {...restField} name={[name, 'name']} className="sm:col-span-5 !mb-0">
                  <Input placeholder="Place name (e.g., National Public School)" />
                </Form.Item>
                <Form.Item {...restField} name={[name, 'distance']} className="sm:col-span-3 !mb-0">
                  <Input placeholder="e.g., 0.6 km (4 mins)" />
                </Form.Item>
                <div className="sm:col-span-1">
                  <Button danger type="text" onClick={() => remove(name)}>
                    Remove
                  </Button>
                </div>
              </div>
            ))}
            <Button type="dashed" onClick={() => add({ type: 'Park', name: '', distance: '' })} size="small">
              + Add Nearby Place
            </Button>
          </div>
        )}
      </Form.List>

      <Divider orientation="left">Media &amp; Optional 3D Model</Divider>
      <p className="text-xs text-slate-500 mb-3">
        If you do not upload a custom .glb/.gltf model, RentNest automatically attaches a matching
        representative 360° architectural 3D view for your property category.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Property Images (JPG/PNG/WEBP, max 5 MB each, up to 8)
          </label>
          <Upload
            multiple
            accept=".jpg,.jpeg,.png,.webp"
            beforeUpload={(file) => {
              if (file.size > 5 * 1024 * 1024) {
                message.error(`${file.name} exceeds 5 MB limit.`);
                return Upload.LIST_IGNORE;
              }
              setImageFiles((prev) => [...prev, file].slice(0, 8));
              return false;
            }}
            onRemove={(file) => {
              setImageFiles((prev) => prev.filter((f) => f.uid !== file.uid));
            }}
            fileList={imageFiles.map((f) => ({ uid: f.uid || f.name, name: f.name, status: 'done' }))}
          >
            <Button icon={<UploadIcon size={15} />}>Select Images</Button>
          </Upload>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Optional 3D House Model (.glb / .gltf, max 15 MB)
          </label>
          <Upload
            maxCount={1}
            accept=".glb,.gltf"
            beforeUpload={(file) => {
              const lower = file.name.toLowerCase();
              if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
                message.error('Only .glb or .gltf 3D model files are supported.');
                return Upload.LIST_IGNORE;
              }
              if (file.size > 15 * 1024 * 1024) {
                message.error('3D model must be 15 MB or smaller.');
                return Upload.LIST_IGNORE;
              }
              setModelFile(file);
              return false;
            }}
            onRemove={() => setModelFile(null)}
            fileList={modelFile ? [{ uid: modelFile.uid || modelFile.name, name: modelFile.name, status: 'done' }] : []}
          >
            <Button icon={<Box size={15} />}>Upload .GLB / .GLTF</Button>
          </Upload>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
        <Button
          type="primary"
          htmlType="submit"
          loading={submitting}
          className="!bg-[#0d9488] hover:!bg-[#0f766e] !px-6"
        >
          {initialProperty ? 'Save Changes' : 'Submit Property'}
        </Button>
      </div>
    </Form>
  );
}
