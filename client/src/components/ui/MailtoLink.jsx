/**
 * Cross-platform mailto link.
 * iOS Safari / Chrome / in-app WebViews often ignore plain <a href="mailto:"> taps
 * (especially with nested icons or long selectable email text). Forcing navigation
 * on the same user gesture is the reliable fix.
 */
export function buildMailtoHref(email, { subject, body } = {}) {
  const address = String(email || '').trim();
  if (!address) return '';

  const params = new URLSearchParams();
  if (subject) params.set('subject', subject);
  if (body) params.set('body', body);
  const qs = params.toString();
  return qs ? `mailto:${address}?${qs}` : `mailto:${address}`;
}

export default function MailtoLink({
  email,
  subject,
  body,
  className = '',
  children,
  onClick,
  ...rest
}) {
  const href = buildMailtoHref(email, { subject, body });

  const handleClick = (event) => {
    onClick?.(event);
    if (event.defaultPrevented || !href) return;

    // Keep href for accessibility / middle-click / no-JS, but drive open via
    // location so iOS WebKit actually launches the mail client.
    event.preventDefault();
    window.location.href = href;
  };

  return (
    <a
      href={href || undefined}
      onClick={handleClick}
      className={`select-none touch-manipulation ${className}`.trim()}
      {...rest}
    >
      {children}
    </a>
  );
}
