import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Mail,
  Sparkles,
  RefreshCw,
  Wrench,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Laptop,
} from 'lucide-react';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { WhatsApp } from '../components/ui/SocialIcons';

const FIXHANCE_WEBSITE_URL = 'https://fixhance.arjunprajapat.in/contact';
const FIXHANCE_EMAIL = 'fixhance@gmail.com';
const FIXHANCE_WHATSAPP_URL =
  "https://wa.me/919358541570?text=Hi%20Fixhance%2C%20I%20saw%20your%20work%20on%20the%20Sew%20Lets%20Face%20It%20website%20and%20I%27d%20like%20to%20talk%20about%20a%20website.";

const services = [
  {
    icon: Sparkles,
    title: 'New website',
    description: 'Designed and built from scratch, fast on mobile, easy to update yourself.',
  },
  {
    icon: RefreshCw,
    title: 'Redesign',
    description: 'Give an existing site a fresh, modern look without losing what works.',
  },
  {
    icon: Wrench,
    title: 'Bug fixes',
    description: 'Something broken, slow or not showing properly? I will track it down and fix it.',
  },
  {
    icon: ShieldCheck,
    title: 'Maintenance',
    description: 'Ongoing updates, new pages and features, and keeping everything running smoothly.',
  },
];

export default function WebDevelopment() {
  useDocumentTitle(
    'Web Design & Development by Fixhance',
    'I design and build fast, beautiful websites for small businesses and creatives. Tell me what you need and I will get back to you.'
  );

  return (
    <div className="bg-cream">
      {/* Hero Header */}
      <section className="relative overflow-hidden border-b border-beige bg-cream-dark/60 py-16 sm:py-20">
        <div className="container-page max-w-4xl text-center">
          <p className="eyebrow mb-3">Portfolio &amp; Client Services</p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl text-charcoal font-serif">
            Web design &amp; development by Fixhance
          </h1>
          <p className="mt-5 text-xl sm:text-2xl font-serif text-terracotta">
            Need a website like this one?
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-[15px] sm:text-base leading-relaxed text-muted">
            I design and build fast, beautiful websites for small businesses and creatives, and I fix and
            maintain existing ones. Tell me what you need and I will get back to you.
          </p>

          {/* Quick CTA Actions */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href={FIXHANCE_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 rounded-sm bg-[#25D366] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#20ba59]"
            >
              <WhatsApp className="size-4 text-white" />
              <span>Chat on WhatsApp</span>
            </a>
            <a
              href={FIXHANCE_WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-sm bg-forest px-5 py-3 text-sm font-medium text-cream shadow-sm transition hover:bg-forest/90"
            >
              <ExternalLink className="size-4" />
              <span>Fixhance Website</span>
            </a>
            <a
              href={`mailto:${FIXHANCE_EMAIL}`}
              className="inline-flex items-center gap-2 rounded-sm border border-beige-dark bg-white px-5 py-3 text-sm font-medium text-charcoal shadow-sm transition hover:border-terracotta hover:text-terracotta"
            >
              <Mail className="size-4" />
              <span>{FIXHANCE_EMAIL}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="container-page max-w-5xl py-14 sm:py-20">
        {/* Project Proof Banner */}
        <div className="mb-14 rounded-md border border-terracotta/30 bg-terracotta/5 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-terracotta">
                <Laptop className="size-4" /> Featured Live Project
              </span>
              <p className="text-lg sm:text-xl font-serif text-charcoal">
                You are looking at one of my projects: this <strong>Sew Lets Face It</strong> website,
                including its custom admin panel.
              </p>
              <p className="text-sm text-muted">
                Crafted with bespoke responsive design, product catalog, class booking flow, Stripe integration, and real-time management.
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium tracking-wide uppercase text-terracotta hover:underline shrink-0"
            >
              <span>Explore site</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* Services Grid */}
        <div className="mb-14">
          <div className="text-center mb-10">
            <p className="eyebrow mb-2">What I Can Do For You</p>
            <h2 className="text-3xl sm:text-4xl text-charcoal font-serif">Services Offered</h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {services.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-sm border border-beige bg-white p-6 sm:p-7 shadow-xs transition hover:border-terracotta/50 hover:shadow-md"
                >
                  <div className="flex items-center gap-3.5 mb-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-cream-dark text-terracotta">
                      <Icon className="size-5" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-serif text-charcoal">{item.title}</h3>
                  </div>
                  <p className="text-sm sm:text-[15px] leading-relaxed text-muted pl-0 sm:pl-13.5">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Contact & Inquiries Card */}
        <div className="rounded-md border border-beige bg-white p-8 sm:p-10 shadow-sm text-center">
          <h2 className="text-2xl sm:text-3xl font-serif text-charcoal">
            Ready to discuss your project?
          </h2>
          <p className="mt-2.5 max-w-xl mx-auto text-sm sm:text-base text-muted">
            Whether you need a new website from scratch, a redesign, bug fixes, or long-term maintenance,
            reach out via WhatsApp or email and I will get back to you promptly.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <a
              href={FIXHANCE_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-sm bg-[#25D366] px-6 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#20ba59]"
            >
              <WhatsApp className="size-4 text-white" />
              <span>WhatsApp (+91 9358541570)</span>
            </a>
            <a
              href={FIXHANCE_WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-sm bg-terracotta px-6 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-terracotta-dark"
            >
              <ExternalLink className="size-4" />
              <span>fixhance.arjunprajapat.in</span>
            </a>
            <a
              href={`mailto:${FIXHANCE_EMAIL}`}
              className="inline-flex items-center gap-2 rounded-sm border border-beige-dark px-6 py-3 text-sm font-medium text-charcoal hover:border-terracotta hover:text-terracotta transition"
            >
              <Mail className="size-4" />
              <span>{FIXHANCE_EMAIL}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
