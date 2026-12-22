import React from 'react';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { GeneralEnquiryForm } from '../../components/forms/GeneralEnquiryForm';

export function ContactPage() {
  return (
    <div>
      <section className="bg-[#0f2942] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-300">Contact RentNest</span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold mt-2">
            We&apos;re Here to Help
          </h1>
          <p className="text-slate-300 mt-3 text-sm sm:text-base">
            Have questions about a property or need more information? We&apos;re here to help!
            Whether you&apos;re looking to rent a home, list your property, or have a general
            enquiry, feel free to send us a message.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-2xl font-extrabold text-[#0f2942] mb-2">
              Contact Information
            </h2>
            {[
              { icon: <MapPin size={19} />, label: 'Headquarters (Demo)', value: 'RentNest Technologies, 100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038' },
              { icon: <Phone size={19} />, label: 'Phone (Demo)', value: '+91 80 4123 5678' },
              { icon: <Mail size={19} />, label: 'Email Support', value: 'support@rentnest.demo' },
              { icon: <Clock size={19} />, label: 'Business Hours', value: 'Monday – Saturday, 9:00 AM – 7:00 PM IST' },
            ].map((item) => (
              <div key={item.label} className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0d9488] flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    {item.label}
                  </div>
                  <div className="text-sm font-semibold text-[#0f2942] mt-0.5 leading-relaxed">
                    {item.value}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-extrabold text-[#0f2942] mb-4">
              Send Us a General Enquiry
            </h2>
            <GeneralEnquiryForm />
          </div>
        </div>
      </section>
    </div>
  );
}
