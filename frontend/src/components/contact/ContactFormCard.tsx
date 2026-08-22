import React, { useState } from 'react';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { contactAPI } from '../../services/api';

const ContactFormCard: React.FC = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    // Clear status when user starts typing again
    if (status !== 'idle') setStatus('idle');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus('idle');

    try {
      // Map frontend fields to backend schema
      await contactAPI.submit({
        name: `${formData.firstName} ${formData.lastName}`.trim(),
        email: formData.email,
        phone: formData.phoneNumber,
        message: formData.message,
      });

      setStatus('success');
      setStatusMessage('Message sent successfully! We\'ll get back to you within 24 hours.');
      setFormData({ firstName: '', lastName: '', email: '', phoneNumber: '', message: '' });
    } catch (err: any) {
      setStatus('error');
      setStatusMessage(
        err.response?.data?.message || 'Something went wrong. Please try again later.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
      {/* Card Header */}
      <div className="mb-8">
        <h2 className="font-syne font-bold text-2xl text-foreground mb-2">
          Send Us a Message
        </h2>
        <p className="font-manrope font-extralight text-sm text-muted-foreground">
          Fill in the form below and our team will get back to you within 24 hours.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* First Name & Last Name Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block font-manrope font-extralight text-xs text-muted-foreground uppercase tracking-wider mb-2">
              First Name
            </label>
            <input
              type="text"
              name="firstName"
              value={formData.firstName}
              onChange={handleInputChange}
              placeholder="John"
              className="w-full bg-input-background border border-border rounded-lg px-4 py-3 font-manrope font-extralight text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent transition-[border-color]"
              required
            />
          </div>

          <div>
            <label className="block font-manrope font-extralight text-xs text-muted-foreground uppercase tracking-wider mb-2">
              Last Name
            </label>
            <input
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleInputChange}
              placeholder="Doe"
              className="w-full bg-input-background border border-border rounded-lg px-4 py-3 font-manrope font-extralight text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent transition-[border-color]"
              required
            />
          </div>
        </div>

        {/* Email */}
        <div>
          <label className="block font-manrope font-extralight text-xs text-muted-foreground uppercase tracking-wider mb-2">
            Email
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            placeholder="john.doe@example.com"
            className="w-full bg-input-background border border-border rounded-lg px-4 py-3 font-manrope font-extralight text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent transition-[border-color]"
            required
          />
        </div>

        {/* Phone Number */}
        <div>
          <label className="block font-manrope font-extralight text-xs text-muted-foreground uppercase tracking-wider mb-2">
            Phone Number
          </label>
          <input
            type="tel"
            name="phoneNumber"
            value={formData.phoneNumber}
            onChange={handleInputChange}
            placeholder="+91 98765 43210"
            className="w-full bg-input-background border border-border rounded-lg px-4 py-3 font-manrope font-extralight text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent transition-[border-color]"
            required
          />
        </div>

        {/* Message */}
        <div>
          <label className="block font-manrope font-extralight text-xs text-muted-foreground uppercase tracking-wider mb-2">
            Message
          </label>
          <textarea
            name="message"
            value={formData.message}
            onChange={handleInputChange}
            placeholder="Tell us about your inquiry..."
            rows={5}
            className="w-full bg-input-background border border-border rounded-lg px-4 py-3 font-manrope font-extralight text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent transition-[border-color] resize-none"
            required
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-accent hover:brightness-90 disabled:opacity-60 disabled:cursor-not-allowed text-accent-foreground font-manrope font-bold text-base py-3.5 rounded-xl transition-[filter,box-shadow,transform] shadow-lg hover:shadow-xl active:scale-[0.96] flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Sending…
            </>
          ) : (
            'Send Message'
          )}
        </button>

        {/* Status Message */}
        {status === 'success' && (
          <div className="flex items-center gap-2 bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 rounded-lg px-4 py-3">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0" />
            <p className="font-manrope text-sm text-green-700 dark:text-green-300">{statusMessage}</p>
          </div>
        )}
        {status === 'error' && (
          <div className="flex items-center gap-2 bg-destructive/10 border border-destructive/20 rounded-lg px-4 py-3">
            <AlertCircle className="w-5 h-5 text-destructive shrink-0" />
            <p className="font-manrope text-sm text-destructive">{statusMessage}</p>
          </div>
        )}
      </form>
    </div>
  );
};

export default ContactFormCard;
