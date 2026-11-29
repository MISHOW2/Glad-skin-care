import { useEffect, useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { getSettings, saveSettings } from '../../api/settings.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SettingsPage() {
  const { data, loading, error } = useAsync(getSettings, []);
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const validate = () => {
    const next = {};
    if (!form.businessName.trim()) next.businessName = 'Business name is required';
    if (!EMAIL_PATTERN.test(form.email)) next.email = 'Enter a valid email address';
    if (!form.phone.trim()) next.phone = 'Phone number is required';
    if (!form.address.trim()) next.address = 'Business address is required';
    if (!EMAIL_PATTERN.test(form.notificationEmail)) next.notificationEmail = 'Enter a valid email address';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await saveSettings(form);
      toast('Settings saved');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (error) return <p className="page-error">Couldn’t load settings: {error.message}</p>;

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your business details and preferences." />

      {loading || !form ? (
        <Skeleton height={460} radius={16} />
      ) : (
        <form className="card settings-form" onSubmit={handleSubmit} noValidate>
          <h2>Business Contact Details</h2>
          <p className="muted">These details will be used on your website and for customer communication.</p>

          <div className="grid-2">
            <Field label="Business name" value={form.businessName} onChange={set('businessName')} error={errors.businessName} />
            <Field label="Email address" type="email" value={form.email} onChange={set('email')} error={errors.email} />
            <Field label="Phone number" value={form.phone} onChange={set('phone')} error={errors.phone} />
          </div>
          <Field label="Business address" as="textarea" rows={3} value={form.address} onChange={set('address')} error={errors.address} />

          <hr />

          <h2>Order Notification Email</h2>
          <p className="muted">New order notifications will be sent to this email address.</p>
          <Field
            label="Order notification email"
            type="email"
            value={form.notificationEmail}
            onChange={set('notificationEmail')}
            error={errors.notificationEmail}
            hint="We’ll send you an email every time a new order is placed on your store."
          />

          <Button type="submit" loading={saving}>Save Settings</Button>
        </form>
      )}
    </>
  );
}
