import { useEffect, useState } from 'react';
import {
  Mail,
  Send,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Bell,
  Package,
  Scissors,
  MessageSquare,
} from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useSettings } from '../../context/SettingsContext';
import { PageHeader, Card, Toggle } from '../../components/admin/AdminUI';
import FormField from '../../components/ui/FormField';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import { PageLoader } from '../../components/ui/Spinner';
import { isEmail } from '../../utils/format';

export default function EmailSettings() {
  const { data, loading, error, reload } = useApi('/settings');
  const { user } = useAuth();
  const { setSettings } = useSettings();
  const { notify } = useToast();

  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  // Show/hide API key
  const [showApiKey, setShowApiKey] = useState(false);

  // Test email state
  const [testEmailTo, setTestEmailTo] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    if (!data?.settings) return;
    const s = data.settings;
    const emailConfig = s.email || {};
    const notifs = emailConfig.notifications || {};

    setValues({
      brevoApiKey: emailConfig.brevoApiKey || '',
      senderEmail: emailConfig.senderEmail || s.contactEmail || '',
      senderName: emailConfig.senderName || s.brandName || 'Sew Lets Face It',
      adminEmail: emailConfig.adminEmail || s.contactEmail || user?.email || '',
      notifications: {
        orderConfirmationCustomer: notifs.orderConfirmationCustomer ?? true,
        orderAlertAdmin: notifs.orderAlertAdmin ?? true,
        orderDispatchedCustomer: notifs.orderDispatchedCustomer ?? true,
        classBookingCustomer: notifs.classBookingCustomer ?? true,
        classBookingAdmin: notifs.classBookingAdmin ?? true,
        contactAlertAdmin: notifs.contactAlertAdmin ?? true,
      },
    });

    setTestEmailTo((prev) => prev || user?.email || s.contactEmail || '');
  }, [data, user]);

  if (loading || (!values && !error)) return <PageLoader />;
  if (error) return <Alert type="error">{error}</Alert>;

  const setField = (field, val) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    setErrors((prev) => ({ ...prev, [`email.${field}`]: undefined }));
  };

  const setNotification = (key, val) => {
    setValues((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, [key]: val },
    }));
  };

  const handleSendTestEmail = async (e) => {
    e?.preventDefault();
    const recipient = testEmailTo.trim();
    if (!recipient || !isEmail(recipient)) {
      setTestResult({
        type: 'error',
        message: 'Please enter a valid email address to receive the test email.',
      });
      return;
    }

    setSendingTest(true);
    setTestResult(null);
    try {
      const { data: res } = await api.post('/settings/test-email', {
        toEmail: recipient,
        apiKey: values.brevoApiKey.trim() || undefined,
        senderEmail: values.senderEmail.trim() || undefined,
        senderName: values.senderName.trim() || undefined,
      });
      setTestResult({
        type: 'success',
        message: res.message || `Test email successfully sent to ${recipient}!`,
      });
      notify('Test email sent successfully!');
    } catch (err) {
      setTestResult({
        type: 'error',
        message: getErrorMessage(err, 'Failed to send test email. Check your Brevo API key and sender identity.'),
      });
    } finally {
      setSendingTest(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = {};

    if (values.senderEmail && !isEmail(values.senderEmail.trim())) {
      found['email.senderEmail'] = 'Please enter a valid sender email address.';
    }
    if (values.adminEmail && !isEmail(values.adminEmail.trim())) {
      found['email.adminEmail'] = 'Please enter a valid admin alert email address.';
    }

    setErrors(found);
    setMessage('');

    if (Object.keys(found).length) {
      setMessage('Please fix the highlighted fields.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        email: {
          brevoApiKey: values.brevoApiKey.trim(),
          senderEmail: values.senderEmail.trim(),
          senderName: values.senderName.trim(),
          adminEmail: values.adminEmail.trim(),
          notifications: values.notifications,
        },
      };

      const { data: res } = await api.put('/settings', payload);
      setSettings(res.settings);
      notify('Email settings & notification rules saved.');
      if (reload) reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setMessage(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const isConfigured = Boolean(data?.settings?.email?.isConfigured);

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        title="Email Settings &amp; Notifications"
        description="Configure your Brevo transactional email credentials, admin notification inboxes, and automated email trigger rules."
        actions={
          <Button type="submit" size="sm" loading={saving}>
            Save changes
          </Button>
        }
      />

      {message && <Alert type="error" className="mb-6">{message}</Alert>}

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Card 1: Brevo Credentials & Addresses */}
        <Card className="space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-beige/80 pb-4">
            <div className="flex items-center gap-2.5">
              <Mail className="size-5 text-terracotta" />
              <h2 className="text-xl font-semibold">Brevo Credentials &amp; Sender</h2>
              {isConfigured ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-forest/10 px-2.5 py-0.5 text-xs font-medium text-forest">
                  <CheckCircle2 className="size-3.5" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                  <AlertCircle className="size-3.5" /> Not configured
                </span>
              )}
            </div>
            <a
              href="https://app.brevo.com/settings/keys/api"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-terracotta hover:underline"
            >
              Get Brevo API key <ExternalLink className="size-3.5" />
            </a>
          </div>

          <FormField
            label="Brevo API Key"
            hint="Starts with xkeysib-... Stored securely and only visible to administrators."
            error={errors['email.brevoApiKey']}
          >
            {(props) => (
              <div className="relative">
                <input
                  {...props}
                  type={showApiKey ? 'text' : 'password'}
                  value={values.brevoApiKey}
                  onChange={(e) => setField('brevoApiKey', e.target.value)}
                  placeholder="xkeysib-..."
                  className="input pr-10 font-mono text-xs"
                  autoComplete="off"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted hover:text-charcoal"
                  aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                >
                  {showApiKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            )}
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Sender Email (From:)"
              hint="Must be verified in your Brevo account."
              error={errors['email.senderEmail']}
            >
              {(props) => (
                <input
                  {...props}
                  type="email"
                  value={values.senderEmail}
                  onChange={(e) => setField('senderEmail', e.target.value)}
                  placeholder="jackie@sewletsfaceit.co.uk"
                />
              )}
            </FormField>

            <FormField
              label="Sender Name"
              hint="Shown as display name in emails."
              error={errors['email.senderName']}
            >
              {(props) => (
                <input
                  {...props}
                  value={values.senderName}
                  onChange={(e) => setField('senderName', e.target.value)}
                  placeholder="Sew Lets Face It"
                  maxLength={80}
                />
              )}
            </FormField>
          </div>

          <FormField
            label="Admin Notification Email (Owner Alerts)"
            hint="The email address where the shop owner/admin receives new order and class booking alerts."
            error={errors['email.adminEmail']}
          >
            {(props) => (
              <input
                {...props}
                type="email"
                value={values.adminEmail}
                onChange={(e) => setField('adminEmail', e.target.value)}
                placeholder="prajapatarjun73222@gmail.com"
              />
            )}
          </FormField>
        </Card>

        {/* Card 2: Test Email Tool */}
        <Card className="space-y-6 p-6">
          <div className="flex items-center gap-2.5 border-b border-beige/80 pb-4">
            <Send className="size-5 text-terracotta" />
            <h2 className="text-xl font-semibold">Test Email Delivery</h2>
          </div>

          <p className="text-xs text-muted leading-relaxed">
            Send a live test message through Brevo to verify that your API credentials and sender address are active and authorized.
          </p>

          {testResult && (
            <Alert type={testResult.type}>
              {testResult.message}
            </Alert>
          )}

          <div className="space-y-4 rounded-sm border border-beige/90 bg-cream/30 p-4">
            <label htmlFor="test-recipient-input" className="label text-xs">
              Send test email to:
            </label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                id="test-recipient-input"
                type="email"
                value={testEmailTo}
                onChange={(e) => setTestEmailTo(e.target.value)}
                placeholder="admin@example.com"
                className="input flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={sendingTest}
                onClick={handleSendTestEmail}
                className="shrink-0"
              >
                <Send className="size-3.5" aria-hidden /> Send test
              </Button>
            </div>
            <p className="text-[11px] text-muted">
              Tip: You can test updated credentials right here even before clicking &ldquo;Save changes&rdquo;.
            </p>
          </div>
        </Card>

        {/* Card 3: Checkboxes / Notification Rules */}
        <Card className="space-y-6 p-6 xl:col-span-2">
          <div className="border-b border-beige/80 pb-4">
            <div className="flex items-center gap-2.5">
              <Bell className="size-5 text-terracotta" />
              <h2 className="text-xl font-semibold">Automated Email Rules (When to send &amp; when not to send)</h2>
            </div>
            <p className="mt-1 text-xs text-muted">
              Turn individual email notifications on or off. Checkboxes control which steps send automated messages.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            {/* Orders Section */}
            <div className="space-y-5 rounded-sm border border-beige/70 bg-white/70 p-5">
              <div className="flex items-center gap-2 text-charcoal">
                <Package className="size-4 text-terracotta" />
                <h3 className="font-semibold text-base">Customer Orders</h3>
              </div>

              <div className="space-y-4">
                <Toggle
                  checked={values.notifications.orderConfirmationCustomer}
                  onChange={(v) => setNotification('orderConfirmationCustomer', v)}
                  label="Send Order Confirmation to Customer"
                  description="Sends an itemized receipt to the buyer immediately after payment succeeds on Stripe."
                />

                <Toggle
                  checked={values.notifications.orderAlertAdmin}
                  onChange={(v) => setNotification('orderAlertAdmin', v)}
                  label="Send New Order Alert to Admin / Owner"
                  description="Sends an instant notification to your admin email with order details and customer contact."
                />

                <Toggle
                  checked={values.notifications.orderDispatchedCustomer}
                  onChange={(v) => setNotification('orderDispatchedCustomer', v)}
                  label="Send Dispatch Notice to Customer"
                  description="Sends a tracking and dispatch notice to the customer when the order status is set to Shipped."
                />
              </div>
            </div>

            {/* Sewing Classes & Contact Section */}
            <div className="space-y-5 rounded-sm border border-beige/70 bg-white/70 p-5">
              <div className="flex items-center gap-2 text-charcoal">
                <Scissors className="size-4 text-terracotta" />
                <h3 className="font-semibold text-base">Sewing Class Bookings</h3>
              </div>

              <div className="space-y-4">
                <Toggle
                  checked={values.notifications.classBookingCustomer}
                  onChange={(v) => setNotification('classBookingCustomer', v)}
                  label="Send Booking Confirmation to Customer"
                  description="Sends class date, time, venue address, and places reserved to the attendee upon payment."
                />

                <Toggle
                  checked={values.notifications.classBookingAdmin}
                  onChange={(v) => setNotification('classBookingAdmin', v)}
                  label="Send New Booking Alert to Admin / Owner"
                  description="Alerts you by email as soon as a customer books places for an upcoming sewing workshop."
                />
              </div>

              <div className="border-t border-beige/60 pt-4">
                <div className="flex items-center gap-2 text-charcoal mb-4">
                  <MessageSquare className="size-4 text-terracotta" />
                  <h3 className="font-semibold text-base">Contact Enquiries</h3>
                </div>

                <Toggle
                  checked={values.notifications.contactAlertAdmin}
                  onChange={(v) => setNotification('contactAlertAdmin', v)}
                  label="Send Website Enquiry Alert to Admin"
                  description="Sends an instant email with customer message and details when someone contacts via the form."
                />
              </div>
            </div>
          </div>
        </Card>
      </div>
    </form>
  );
}
