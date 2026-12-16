import { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  ImageOff,
  Mail,
  CreditCard,
  Eye,
  EyeOff,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import useApi from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { useSettings } from '../../context/SettingsContext';
import { PageHeader, Card, Toggle } from '../../components/admin/AdminUI';
import FormField from '../../components/ui/FormField';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import { PageLoader } from '../../components/ui/Spinner';
import { isEmail, isHttpUrl, normalizeImageUrl, onImageUrlPaste, sizedImage } from '../../utils/format';

const isUrl = isHttpUrl;

function ImageInput({ label, value, onChange, error, hint }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-6 flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-beige/60">
        {isUrl(value) ? <img src={sizedImage(value, 120)} alt="" className="size-full object-cover" /> : <ImageOff className="size-4 text-muted" />}
      </div>
      <FormField label={label} error={error} hint={hint} className="flex-1">
        {(props) => (
          <input
            {...props}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onPaste={(e) => onImageUrlPaste(e, onChange)}
            onBlur={() => {
              const next = normalizeImageUrl(value);
              if (next !== value) onChange(next);
            }}
            placeholder="https://…"
          />
        )}
      </FormField>
    </div>
  );
}

function ImageList({ label, hint, values, onChange, max, error }) {
  const updateAt = (index, value) => onChange(values.map((u, idx) => (idx === index ? value : u)));
  return (
    <div>
      <p className="label">{label}</p>
      {hint && <p className="-mt-1 mb-3 text-xs text-muted">{hint}</p>}
      {error && <p className="mb-2 text-xs text-red-700">{error}</p>}
      <ul className="space-y-3">
        {values.map((url, i) => (
          <li key={i} className="flex items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-beige/60">
              {isUrl(url) ? <img src={sizedImage(url, 100)} alt="" className="size-full object-cover" /> : <ImageOff className="size-4 text-muted" />}
            </div>
            <input
              value={url}
              onChange={(e) => updateAt(i, e.target.value)}
              onPaste={(e) => onImageUrlPaste(e, (v) => updateAt(i, v))}
              onBlur={() => {
                const next = normalizeImageUrl(url);
                if (next !== url) updateAt(i, next);
              }}
              placeholder="https://…"
              className="input flex-1"
              aria-label={`${label} ${i + 1}`}
            />
            <button
              type="button"
              onClick={() => onChange(values.filter((_, idx) => idx !== i))}
              className="rounded-sm p-2 text-muted hover:bg-red-50 hover:text-red-700"
              aria-label="Remove image"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      {values.length < max && (
        <Button type="button" size="sm" variant="light" className="mt-3" onClick={() => onChange([...values, ''])}>
          <Plus className="size-4" aria-hidden /> Add image
        </Button>
      )}
    </div>
  );
}

export default function Settings() {
  const { data, loading, error, setData } = useApi('/settings');
  const { setSettings } = useSettings();
  const { notify } = useToast();
  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearMessage, setClearMessage] = useState(null);
  const [showStripeSecret, setShowStripeSecret] = useState(false);
  const [showStripeWebhook, setShowStripeWebhook] = useState(false);
  const [testingStripe, setTestingStripe] = useState(false);
  const [stripeTestResult, setStripeTestResult] = useState(null);

  useEffect(() => {
    if (!data?.settings) return;
    const s = data.settings;
    setValues({
      brandName: s.brandName || '',
      brandDescription: s.brandDescription || '',
      contactEmail: s.contactEmail || '',
      contactPhone: s.contactPhone || '',
      announcement: s.announcement || '',
      social: { instagram: '', facebook: '', etsy: '', website: '', ...s.social },
      images: { hero: [], story: '', custom: '', banner: '', instagram: [], ...s.images },
      orders: {
        enabled: Boolean(s.orders?.enabled),
        shippingFlatRate: String(s.orders?.shippingFlatRate ?? 0),
        freeShippingOver: String(s.orders?.freeShippingOver ?? 0),
      },
      stripe: {
        secretKey: s.stripe?.secretKey || '',
        webhookSecret: s.stripe?.webhookSecret || '',
      },
    });
  }, [data]);

  if (loading || (!values && !error)) return <PageLoader />;
  if (error) return <Alert type="error">{error}</Alert>;

  const set = (path, value) => {
    setValues((v) => {
      const [group, key] = path.split('.');
      return key ? { ...v, [group]: { ...v[group], [key]: value } } : { ...v, [group]: value };
    });
    setErrors((e) => ({ ...e, [path]: undefined }));
  };

  const handleClearTestRecords = async () => {
    if (
      !window.confirm(
        'Are you sure you want to delete all test orders and class bookings? This will truncate orders and bookings and restore product stock and class seats.'
      )
    ) {
      return;
    }
    setClearing(true);
    setClearMessage(null);
    try {
      const { data: res } = await api.post('/settings/clear-test-records');
      setClearMessage({ type: 'success', text: res.message });
      notify('Test records cleared successfully.');
    } catch (err) {
      setClearMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setClearing(false);
    }
  };

  const handleTestStripe = async () => {
    setTestingStripe(true);
    setStripeTestResult(null);
    try {
      const { data: res } = await api.post('/settings/test-stripe', {
        secretKey: values.stripe.secretKey.trim() || undefined,
        webhookSecret: values.stripe.webhookSecret.trim() || undefined,
      });
      setStripeTestResult({ type: 'success', text: res.message });
      notify('Stripe connection verified.');
    } catch (err) {
      setStripeTestResult({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setTestingStripe(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    if (values.brandName.trim().length < 2) found.brandName = 'Please enter the brand name.';
    if (values.contactEmail && !isEmail(values.contactEmail)) found.contactEmail = 'Please enter a valid email.';
    if (values.contactPhone.trim() && !/^[+\d][\d\s()-]{6,24}$/.test(values.contactPhone.trim())) {
      found.contactPhone = 'Please enter a valid phone number.';
    }
    if (values.announcement.length > 160) found.announcement = 'Keep the announcement to 160 characters.';
    const normalizedImages = {
      ...values.images,
      story: normalizeImageUrl(values.images.story),
      custom: normalizeImageUrl(values.images.custom),
      banner: normalizeImageUrl(values.images.banner),
      hero: values.images.hero.map((u) => normalizeImageUrl(u)),
      instagram: values.images.instagram.map((u) => normalizeImageUrl(u)),
    };
    setValues((v) => ({ ...v, images: normalizedImages }));

    for (const key of ['instagram', 'facebook', 'etsy', 'website']) {
      if (values.social[key] && !isUrl(values.social[key])) found[`social.${key}`] = 'Must be a full URL starting with https://';
    }
    for (const key of ['story', 'custom', 'banner']) {
      if (normalizedImages[key] && !isUrl(normalizedImages[key])) found[`images.${key}`] = 'Must be a full URL starting with https://';
    }
    if (normalizedImages.hero.some((u) => u && !isUrl(u))) found['images.hero'] = 'Each hero image must be a full https:// URL.';
    if (normalizedImages.instagram.some((u) => u && !isUrl(u))) found['images.instagram'] = 'Each gallery image must be a full https:// URL.';
    const flat = Number(values.orders.shippingFlatRate);
    const freeOver = Number(values.orders.freeShippingOver);
    if (values.orders.shippingFlatRate === '' || !Number.isFinite(flat) || flat < 0 || flat > 100) {
      found['orders.shippingFlatRate'] = 'Enter an amount between £0 and £100.';
    }
    if (values.orders.freeShippingOver === '' || !Number.isFinite(freeOver) || freeOver < 0 || freeOver > 10000) {
      found['orders.freeShippingOver'] = 'Enter 0 to turn this off, or an amount up to £10,000.';
    }
    const stripeSecret = values.stripe.secretKey.trim();
    const stripeWebhook = values.stripe.webhookSecret.trim();
    if (stripeSecret && !/^[sr]k_(test|live)_\S+$/.test(stripeSecret)) {
      found['stripe.secretKey'] = 'Secret key must start with sk_test_, sk_live_, rk_test_, or rk_live_.';
    }
    if (stripeWebhook && !/^whsec_\S+$/.test(stripeWebhook)) {
      found['stripe.webhookSecret'] = 'Webhook secret must start with whsec_.';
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
        ...values,
        contactPhone: values.contactPhone.trim(),
        images: {
          ...normalizedImages,
          hero: normalizedImages.hero.filter(Boolean),
          instagram: normalizedImages.instagram.filter(Boolean),
        },
        orders: {
          enabled: values.orders.enabled,
          shippingFlatRate: Math.round(flat * 100) / 100,
          freeShippingOver: Math.round(freeOver * 100) / 100,
        },
        stripe: {
          secretKey: stripeSecret,
          webhookSecret: stripeWebhook,
        },
      };
      const { data: res } = await api.put('/settings', payload);
      setData({ settings: res.settings });
      setSettings(res.settings);
      notify('Settings saved.');
    } catch (err) {
      setErrors(getFieldErrors(err));
      setMessage(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        title="Settings"
        description="Brand details, contact information and homepage content."
        actions={
          <Button type="submit" size="sm" loading={saving}>
            Save settings
          </Button>
        }
      />
      {message && <Alert type="error" className="mb-6">{message}</Alert>}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="space-y-5 p-6">
          <h2 className="text-2xl">Brand</h2>
          <FormField label="Brand name" required error={errors.brandName}>
            {(props) => <input {...props} value={values.brandName} onChange={(e) => set('brandName', e.target.value)} maxLength={80} />}
          </FormField>
          <FormField label="Brand description" hint="Shown in the footer." error={errors.brandDescription}>
            {(props) => (
              <textarea {...props} rows={3} value={values.brandDescription} onChange={(e) => set('brandDescription', e.target.value)} maxLength={600} />
            )}
          </FormField>
          <FormField label="Contact email" error={errors.contactEmail}>
            {(props) => <input {...props} type="email" value={values.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />}
          </FormField>
          <FormField label="Contact phone" hint="Shown on the Sewing Classes page and the Contact page. Leave blank to hide." error={errors.contactPhone}>
            {(props) => (
              <input {...props} type="tel" value={values.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} maxLength={30} placeholder="+44 7…" />
            )}
          </FormField>
          <FormField label="Homepage announcement" hint={`${values.announcement.length}/160 - shown in the bar at the top of every page.`} error={errors.announcement}>
            {(props) => <input {...props} value={values.announcement} onChange={(e) => set('announcement', e.target.value)} maxLength={160} />}
          </FormField>
        </Card>

        <Card className="space-y-5 p-6">
          <h2 className="text-2xl">Social links</h2>
          {[
            ['instagram', 'Instagram'],
            ['facebook', 'Facebook'],
            ['etsy', 'Etsy shop'],
            ['website', 'Existing website'],
          ].map(([key, label]) => (
            <FormField key={key} label={label} error={errors[`social.${key}`]}>
              {(props) => <input {...props} value={values.social[key]} onChange={(e) => set(`social.${key}`, e.target.value)} placeholder="https://…" />}
            </FormField>
          ))}
        </Card>

        <Card className="space-y-5 p-6 xl:col-span-2">
          <div>
            <h2 className="text-2xl">Online ordering &amp; delivery</h2>
            <p className="mt-1 text-xs text-muted">UK delivery only. Customers pay by card through Stripe.</p>
          </div>
          {!data.settings.stripeConfigured && (
            <Alert type="warning" title="Stripe is not connected">
              Add your Stripe Secret Key and Webhook Secret in the Stripe Payment Keys section below (or in the server environment) to take payments.
              Until then the bag shows a &ldquo;contact us&rdquo; message instead of a checkout button.
            </Alert>
          )}
          <Toggle
            checked={values.orders.enabled}
            onChange={(v) => set('orders.enabled', v)}
            label="Accept online orders"
            description="Turn off to pause checkout (for example while away). Customers can still send enquiries."
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="UK delivery charge (£)" error={errors['orders.shippingFlatRate']} hint="Flat rate per order.">
              {(props) => (
                <input
                  {...props}
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  inputMode="decimal"
                  value={values.orders.shippingFlatRate}
                  onChange={(e) => set('orders.shippingFlatRate', e.target.value)}
                />
              )}
            </FormField>
            <FormField label="Free delivery over (£)" error={errors['orders.freeShippingOver']} hint="Set to 0 to never offer free delivery.">
              {(props) => (
                <input
                  {...props}
                  type="number"
                  min="0"
                  max="10000"
                  step="0.01"
                  inputMode="decimal"
                  value={values.orders.freeShippingOver}
                  onChange={(e) => set('orders.freeShippingOver', e.target.value)}
                />
              )}
            </FormField>
          </div>
        </Card>

        {/* Stripe Payment Keys */}
        <Card className="space-y-5 p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-beige/80 pb-4">
            <div className="flex items-start gap-3">
              <div className="mt-1 flex size-10 items-center justify-center rounded-sm bg-terracotta/10 text-terracotta">
                <CreditCard className="size-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-semibold">Stripe Payment Keys</h2>
                  {data?.settings?.stripe?.isConfigured ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-forest/10 px-2.5 py-0.5 text-xs font-medium text-forest">
                      <CheckCircle2 className="size-3.5" />
                      {data.settings.stripe.mode === 'live'
                        ? 'Connected (Live mode)'
                        : data.settings.stripe.mode === 'test'
                        ? 'Connected (Test mode)'
                        : 'Connected'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                      <AlertCircle className="size-3.5" /> Not configured
                    </span>
                  )}
                  {data?.settings?.stripe?.source === 'env' && (
                    <span className="rounded-full bg-beige/70 px-2.5 py-0.5 text-xs text-muted">
                      Using server .env fallback
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted">
                  Configure Stripe API credentials for shop orders and sewing class bookings. Saved keys override server environment variables.
                </p>
              </div>
            </div>
            <a
              href="https://dashboard.stripe.com/apikeys"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-terracotta hover:underline"
            >
              Get Stripe API keys <ExternalLink className="size-3.5" />
            </a>
          </div>

          {(data?.settings?.stripe?.hasEnvSecretKey || data?.settings?.stripe?.hasEnvWebhookSecret) &&
            (!values.stripe.secretKey || !values.stripe.webhookSecret) && (
              <Alert type="info">
                Server environment fallback is active for blank fields. Enter keys here to override them from the admin panel.
              </Alert>
            )}

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Stripe Secret Key"
              hint="Use sk_test_... while testing or sk_live_... for live payments. Stored securely for admins only."
              error={errors['stripe.secretKey']}
            >
              {(props) => (
                <div className="relative">
                  <input
                    {...props}
                    type={showStripeSecret ? 'text' : 'password'}
                    value={values.stripe.secretKey}
                    onChange={(e) => set('stripe.secretKey', e.target.value)}
                    placeholder="sk_test_... or sk_live_..."
                    className="input pr-10 font-mono text-xs"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStripeSecret((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted hover:text-charcoal"
                    aria-label={showStripeSecret ? 'Hide Stripe secret key' : 'Show Stripe secret key'}
                  >
                    {showStripeSecret ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              )}
            </FormField>

            <FormField
              label="Stripe Webhook Signing Secret"
              hint={`Endpoint URL: ${import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : '')}/api/orders/webhook`}
              error={errors['stripe.webhookSecret']}
            >
              {(props) => (
                <div className="relative">
                  <input
                    {...props}
                    type={showStripeWebhook ? 'text' : 'password'}
                    value={values.stripe.webhookSecret}
                    onChange={(e) => set('stripe.webhookSecret', e.target.value)}
                    placeholder="whsec_..."
                    className="input pr-10 font-mono text-xs"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStripeWebhook((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted hover:text-charcoal"
                    aria-label={showStripeWebhook ? 'Hide webhook secret' : 'Show webhook secret'}
                  >
                    {showStripeWebhook ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              )}
            </FormField>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-beige/90 bg-cream/30 p-4">
            <p className="text-xs text-muted">
              Verify that your Stripe secret key connects to Stripe before saving.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={testingStripe}
              onClick={handleTestStripe}
            >
              Test Stripe connection
            </Button>
          </div>

          {stripeTestResult && (
            <Alert type={stripeTestResult.type}>
              {stripeTestResult.text}
            </Alert>
          )}
        </Card>

        {/* Email Settings Callout */}
        <Card className="space-y-4 p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="mt-1 flex size-10 items-center justify-center rounded-sm bg-terracotta/10 text-terracotta">
                <Mail className="size-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-semibold">Transactional Email &amp; Notifications</h2>
                  {data?.settings?.email?.isConfigured ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-forest/10 px-2.5 py-0.5 text-xs font-medium text-forest">
                      <CheckCircle2 className="size-3.5" /> Configured
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                      <AlertCircle className="size-3.5" /> Not configured
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted">
                  Brevo API credentials, sender addresses, admin notification inboxes, and automated order &amp; class booking rules are now managed in the dedicated Emails menu.
                </p>
              </div>
            </div>
            <Button to="/admin/emails" variant="outline" size="sm">
              Open Email Settings &rarr;
            </Button>
          </div>
        </Card>

        <Card className="space-y-6 p-6 xl:col-span-2">
          <div>
            <h2 className="text-2xl">Homepage images</h2>
            <p className="mt-1 text-xs text-muted">
              Replace the demo photography with your own image URLs at any time. Google Drive links convert automatically.
            </p>
          </div>
          <ImageList
            label="Hero slideshow"
            hint="Large images at the top of the homepage (up to 5). Landscape photos work best."
            values={values.images.hero}
            onChange={(v) => set('images.hero', v)}
            max={5}
            error={errors['images.hero']}
          />
          <div className="grid gap-5 lg:grid-cols-3">
            <ImageInput label="Brand story image" value={values.images.story} onChange={(v) => set('images.story', v)} error={errors['images.story']} />
            <ImageInput label="Custom creation image" value={values.images.custom} onChange={(v) => set('images.custom', v)} error={errors['images.custom']} />
            <ImageInput label="Brand banner image" value={values.images.banner} onChange={(v) => set('images.banner', v)} error={errors['images.banner']} />
          </div>
          <ImageList
            label="Instagram-style gallery"
            hint="These images link to your Instagram profile. They are not a live feed."
            values={values.images.instagram}
            onChange={(v) => set('images.instagram', v)}
            max={12}
            error={errors['images.instagram']}
          />
        </Card>

        {/* Clear Test Records */}
        {/* <Card className="space-y-4 border border-red-200 bg-red-50/20 p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Trash2 className="size-5 text-red-700" />
                <h2 className="text-xl font-semibold text-red-950">Clear Test Records</h2>
              </div>
              <p className="mt-1 text-xs text-muted">
                Delete all test orders and class bookings created during testing. This truncates only orders and bookings, and automatically restores product inventory and class seats.
              </p>
            </div>
            <Button
              type="button"
              variant="danger"
              size="sm"
              loading={clearing}
              onClick={handleClearTestRecords}
            >
              <Trash2 className="size-4" aria-hidden /> Clear test records
            </Button>
          </div>
          {clearMessage && (
            <Alert type={clearMessage.type} className="mt-2">
              {clearMessage.text}
            </Alert>
          )}
        </Card> */}
      </div>
    </form>
  );
}
