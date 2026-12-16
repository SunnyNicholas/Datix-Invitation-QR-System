"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Playfair_Display, Manrope } from "next/font/google";
import {
  Search,
  ShieldCheck,
  QrCode,
  Heart,
  Cake,
  GraduationCap,
  Baby,
  Gem,
  Building2,
} from "lucide-react";
import { DatixLogoMark } from "@/components/DatixLogo";
import styles from "./page.module.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  style: ["normal", "italic"],
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const WHATSAPP_NUMBER = "255746235381";
const WHATSAPP_DISPLAY = "+255 746 235 381";
const INSTAGRAM_HANDLE = "@datix.solution";
const INSTAGRAM_URL = "https://instagram.com/datix.solution/";

function waLink(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.04 2c-5.52 0-10 4.48-10 10 0 1.77.46 3.5 1.34 5.02L2 22l5.13-1.35A9.96 9.96 0 0 0 12.04 22c5.52 0 10-4.48 10-10s-4.48-10-10-10Zm0 18.2c-1.6 0-3.16-.43-4.52-1.24l-.32-.19-3.05.8.81-2.97-.21-.31A8.17 8.17 0 0 1 3.8 12c0-4.55 3.7-8.24 8.24-8.24s8.24 3.7 8.24 8.24-3.7 8.2-8.24 8.2Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.78.97-.14.17-.29.19-.53.06-.25-.12-1.05-.38-2-1.23-.74-.66-1.24-1.47-1.39-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.56-1.34-.76-1.83-.2-.48-.41-.42-.56-.42-.14 0-.31-.02-.47-.02-.17 0-.44.06-.67.31-.23.25-.87.85-.87 2.08 0 1.23.89 2.42 1.02 2.58.12.17 1.75 2.67 4.25 3.74.59.26 1.06.41 1.42.52.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.14-1.18-.06-.11-.23-.17-.48-.29Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" />
    </svg>
  );
}

function Check({ color }: { color: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/** One-time scroll reveal, mirroring the original IntersectionObserver behavior. */
function Reveal({
  children,
  className = "",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  // Must start false on both server and client — Node has no IntersectionObserver,
  // so any attempt to fold "unsupported" into the initial state diverges between
  // SSR and the client's pre-effect render and triggers a hydration mismatch.
  // Availability is only resolved once we're client-side, inside the effect.
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setInView(true);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`${styles.reveal} ${inView ? styles.revealIn : ""} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

const STEPS = [
  {
    title: "Pick a package",
    desc: "Choose Nyasa, Tanganyika or Victoria based on the features your event needs.",
    tone: styles.stepNoTeal,
  },
  {
    title: "Send your details",
    desc: "Message us on WhatsApp with your event info and preferred style.",
    tone: styles.stepNoCoral,
  },
  {
    title: "Share instantly",
    desc: "Receive your finished card and send it straight to your guests' phones.",
    tone: styles.stepNoGold,
  },
];

const EVENTS = [
  { icon: Heart, label: "Wedding", glow: "teal" },
  { icon: Cake, label: "Birthday", glow: "coral" },
  { icon: GraduationCap, label: "Graduation", glow: "gold" },
  { icon: Baby, label: "Baby Shower", glow: "teal" },
  { icon: Gem, label: "Engagement", glow: "gold" },
  { icon: Building2, label: "Corporate", glow: "coral" },
];

const STYLE_PREVIEWS = [
  {
    key: "nyasa",
    cls: styles.spNyasa,
    kicker: "Nyasa",
    title: "Quiet & Elegant",
    sub: "Single-template simplicity",
    name: "Nyasa",
    tier: "Entry tier",
  },
  {
    key: "tanganyika",
    cls: styles.spTanganyika,
    kicker: "Tanganyika",
    title: "Warm & Detailed",
    sub: "Two designs + RSVP",
    name: "Tanganyika",
    tier: "Most popular",
  },
  {
    key: "victoria",
    cls: styles.spVictoria,
    kicker: "Victoria",
    title: "Fully Bespoke",
    sub: "Custom & animated",
    name: "Victoria",
    tier: "Premium tier",
  },
];

const PACKAGES = [
  {
    lake: "Lake Nyasa",
    name: "Nyasa",
    amount: "2,000",
    accent: "#3fb6b3",
    featured: false,
    features: [
      "1 elegant template",
      "Static digital card",
      "Delivery within 24 hours",
      "Unlimited sharing",
    ],
  },
  {
    lake: "Lake Tanganyika",
    name: "Tanganyika",
    amount: "2,500",
    accent: "#f3703a",
    featured: true,
    features: [
      "2 template designs",
      "SMS reminder",
      "Event attendance report",
      "RSVP link included",
      "Delivery within 12 hours",
    ],
  },
  {
    lake: "Lake Victoria",
    name: "Victoria",
    amount: "5,000",
    accent: "#d9a857",
    featured: false,
    features: [
      "Fully custom design",
      "Animated video invite",
      "RSVP & guest tracking",
      "SMS reminder",
      "Event attendance report",
      "Same-day delivery + 2 revisions",
    ],
  },
];

const FAQS = [
  {
    q: "How fast will my card be ready?",
    a: "Delivery depends on your package — Nyasa ships within 24 hours, Tanganyika within 12 hours, and Victoria the same day plus two rounds of revisions.",
  },
  {
    q: "What do I actually receive?",
    a: "A ready-to-share digital card sent to your WhatsApp — an image or link for Nyasa and Tanganyika, and a short animated video for Victoria — sized for status updates, group chats and printing.",
  },
  {
    q: "Can I change details after I approve the design?",
    a: "Small edits like spelling or timing are always free. Victoria includes two full revision rounds; Nyasa and Tanganyika can add a revision on request.",
  },
  {
    q: "Do you design for events other than weddings?",
    a: "Yes — birthdays, graduations, baby showers, engagements and corporate events all get templates matched to the occasion.",
  },
  {
    q: "How do I pay?",
    a: "Mobile money (M-Pesa, Tigo Pesa, Airtel Money) or bank transfer — we'll confirm the details with you directly on WhatsApp before we start.",
  },
];

function FaqItem({
  q,
  a,
  isOpen,
  onToggle,
}: {
  q: string;
  a: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [maxHeight, setMaxHeight] = useState("0px");

  useEffect(() => {
    setMaxHeight(isOpen ? `${panelRef.current?.scrollHeight ?? 0}px` : "0px");
  }, [isOpen]);

  return (
    <div className={`${styles.faqItem} ${isOpen ? styles.faqItemOpen : ""}`}>
      <button
        className={styles.faqQ}
        aria-expanded={isOpen}
        onClick={onToggle}
        type="button"
      >
        <span>{q}</span>
        <span className={styles.faqPlus} />
      </button>
      <div ref={panelRef} className={styles.faqA} style={{ maxHeight }}>
        <p>{a}</p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinkList = (
    <>
      <a href="#how">How It Works</a>
      <a href="#events">Events</a>
      <a href="#packages">Packages</a>
      <a href="#faq">FAQ</a>
    </>
  );

  return (
    <div
      className={`datixLanding ${manrope.className}`}
      style={
        {
          "--font-display": playfair.style.fontFamily,
          "--font-body": manrope.style.fontFamily,
        } as React.CSSProperties
      }
    >
      <div
        className={styles.glow}
        style={{
          width: 520,
          height: 520,
          background: "var(--teal)",
          top: -180,
          left: -120,
          opacity: 0.16,
        }}
      />
      <div
        className={styles.glow}
        style={{
          width: 460,
          height: 460,
          background: "var(--gold)",
          top: 60,
          right: -160,
          opacity: 0.12,
        }}
      />

      <header
        className={styles.header}
        style={{
          boxShadow: scrolled ? "0 12px 30px -20px rgba(0,0,0,0.6)" : "none",
        }}
      >
        <div className={`${styles.container} ${styles.navRow}`}>
          <a href="#top" className={styles.brand}>
            <span className={styles.brandMark} aria-hidden="true">
              <DatixLogoMark className="w-5 h-5" />
            </span>
            Datix Solution
          </a>
          <nav className={styles.navLinks} aria-label="Primary">
            {navLinkList}
          </nav>
          <div className={styles.navActions}>
            <Link href="/admin/login" className={styles.adminLink}>
              <ShieldCheck size={14} />
              <span>Admin Login</span>
            </Link>
            <a
              className={`${styles.btn} ${styles.btnWhatsapp} ${styles.btnSmall}`}
              href={waLink("Hi Datix, I'd like to order an invitation card.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon />
              <span>WhatsApp</span>
            </a>
            <button
              className={`${styles.navToggle} ${mobileOpen ? styles.navToggleOpen : ""}`}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
              type="button"
            >
              <span className={styles.navToggleBar} />
            </button>
          </div>
        </div>
        {mobileOpen && (
          <div className={styles.mobileMenu}>
            <a href="#how" onClick={() => setMobileOpen(false)}>
              How It Works
            </a>
            <a href="#events" onClick={() => setMobileOpen(false)}>
              Events
            </a>
            <a href="#packages" onClick={() => setMobileOpen(false)}>
              Packages
            </a>
            <a href="#faq" onClick={() => setMobileOpen(false)}>
              FAQ
            </a>
            <Link href="/find" onClick={() => setMobileOpen(false)}>
              Find My Invitation
            </Link>
            <Link href="/scanner" onClick={() => setMobileOpen(false)}>
              Gate Scanner
            </Link>
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero */}
        <section className={styles.hero}>
          <div className={styles.contours} aria-hidden="true">
            <svg
              className={styles.setA}
              viewBox="0 0 1200 500"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M-20 260 C 180 200, 260 320, 420 250 S 700 140, 860 230 S 1100 300, 1240 210"
                stroke="#3fb6b3"
                strokeWidth="1.2"
              />
              <path
                d="M-20 310 C 200 250, 300 380, 460 300 S 740 190, 900 280 S 1120 350, 1240 260"
                stroke="#3fb6b3"
                strokeWidth="1"
                opacity="0.6"
              />
              <path
                d="M-20 130 C 160 90, 240 190, 400 140 S 660 60, 840 130 S 1080 170, 1240 100"
                stroke="#d9a857"
                strokeWidth="1"
                opacity="0.5"
              />
            </svg>
            <svg
              className={styles.setB}
              viewBox="0 0 1200 500"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M-20 380 C 220 330, 320 430, 500 360 S 780 280, 960 350 S 1140 400, 1240 330"
                stroke="#3fb6b3"
                strokeWidth="1"
                opacity="0.5"
              />
              <path
                d="M-20 420 C 240 380, 340 460, 520 400 S 800 330, 980 400 S 1150 440, 1240 380"
                stroke="#d9a857"
                strokeWidth="1"
                opacity="0.4"
              />
            </svg>
          </div>
          <div className={`${styles.container} ${styles.heroGrid}`}>
            <div>
              <span className={styles.eyebrow}>
                Digital Invitation Cards · Tanzania
              </span>
              <h1>
                Invitations that make <em>an entrance.</em>
              </h1>
              <p className={styles.leadText}>
                Modern digital cards for weddings, birthdays, graduations and
                every celebration worth announcing — designed with care,
                delivered straight to WhatsApp, ready to share in minutes.
              </p>
              <div className={styles.heroActions}>
                <a
                  className={`${styles.btn} ${styles.btnWhatsapp}`}
                  href={waLink(
                    "Hi Datix, I'd like to order an invitation card.",
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppIcon />
                  Order on WhatsApp
                </a>
                <a
                  className={`${styles.btn} ${styles.btnOutline}`}
                  href="#packages"
                >
                  View Packages
                </a>
              </div>
              <div className={styles.heroFacts}>
                <div className={styles.heroFact}>
                  <div className={styles.num}>3</div>
                  <div className={styles.label}>Card packages</div>
                </div>
                <div className={styles.heroFact}>
                  <div className={styles.num}>12h</div>
                  <div className={styles.label}>Fastest delivery</div>
                </div>
                <div className={styles.heroFact}>
                  <div className={styles.num}>6</div>
                  <div className={styles.label}>Event types</div>
                </div>
              </div>
            </div>
            <div className={styles.heroVisual}>
              <div className={styles.inviteStack}>
                <div
                  className={`${styles.inviteCard} ${styles.inviteCardBack}`}
                />
                <div
                  className={`${styles.inviteCard} ${styles.inviteCardFront}`}
                >
                  <div className={styles.inviteKicker}>You&apos;re Invited</div>
                  <div className={styles.inviteRule} />
                  <div className={styles.inviteNames}>
                    Ethan <span className={styles.inviteAmp}>&amp;</span> Elsa
                  </div>
                  <div className={styles.inviteDate}>
                    12 · 07 · 2026 — Dar es Salaam
                  </div>
                  <div className={styles.inviteTag}>Sample Template</div>
                </div>
                <div className={styles.inviteBadge}>
                  <span className={styles.inviteBadgeDot} />
                  <span>Delivered on WhatsApp</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className={styles.container}>
          <div className={styles.dividerLine} />
        </div>

        {/* How It Works */}
        <section className={styles.sectionPad} id="how">
          <div className={styles.container}>
            <Reveal className={styles.sectionHead}>
              <span className={styles.eyebrow}>The Process</span>
              <h2>From idea to inbox in three steps</h2>
              <p>
                No design software, no waiting rooms — just a WhatsApp chat and
                a card ready to send.
              </p>
            </Reveal>
            <div className={styles.steps}>
              {STEPS.map((s, i) => (
                <Reveal key={s.title} className={styles.step}>
                  <div className={`${styles.stepNo} ${s.tone}`}>{i + 1}</div>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                  {i < STEPS.length - 1 && (
                    <div className={styles.stepConnector} />
                  )}
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Events */}
        <section
          className={styles.sectionPad}
          id="events"
          style={{
            background: "var(--ink-950)",
            borderBlock: "1px solid var(--line)",
          }}
        >
          <div className={styles.container}>
            <Reveal className={styles.sectionHead}>
              <span className={styles.eyebrow}>Every Occasion</span>
              <h2>Choose your event</h2>
              <p>
                Every template is built around the occasion first — so the
                design always fits the moment.
              </p>
            </Reveal>
            <div className={styles.eventsGrid}>
              {EVENTS.map((e) => {
                const Icon = e.icon;
                const glowVar =
                  e.glow === "teal"
                    ? "var(--teal-soft)"
                    : e.glow === "coral"
                      ? "var(--coral-soft)"
                      : "var(--gold-soft)";
                return (
                  <Reveal
                    key={e.label}
                    className={styles.eventCard}
                    style={
                      {
                        ["--glow-color" as string]: glowVar,
                      } as React.CSSProperties
                    }
                  >
                    <div className={styles.eventIcon}>
                      <Icon size={22} strokeWidth={1.6} />
                    </div>
                    <h3>{e.label}</h3>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Style previews */}
        <section className={styles.sectionPad}>
          <div className={styles.container}>
            <Reveal className={styles.sectionHead}>
              <span className={styles.eyebrow}>Style Direction</span>
              <h2>Three templates, one for every kind of celebration</h2>
              <p>
                Each package tier draws from its own design language — previewed
                below with sample text.
              </p>
            </Reveal>
            <div className={styles.stylesGrid}>
              {STYLE_PREVIEWS.map((s) => (
                <Reveal key={s.key} className={styles.styleCard}>
                  <div className={`${styles.stylePreview} ${s.cls}`}>
                    <div className={styles.rule} />
                    <div className={styles.kicker}>{s.kicker}</div>
                    <div
                      className={styles.title}
                      style={{ color: "var(--text)" }}
                    >
                      {s.title}
                    </div>
                    <div className={styles.sub}>{s.sub}</div>
                  </div>
                  <div className={styles.styleMeta}>
                    <span className={styles.name}>{s.name}</span>
                    <span className={styles.tier}>{s.tier}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Packages */}
        <section
          className={styles.sectionPad}
          id="packages"
          style={{
            background: "var(--ink-950)",
            borderBlock: "1px solid var(--line)",
          }}
        >
          <div className={styles.container}>
            <Reveal className={styles.sectionHead}>
              <span className={styles.eyebrow}>
                Named After Tanzania&apos;s Great Lakes
              </span>
              <h2>Our packages</h2>
              <p>
                Pick the tier that matches your event — every package delivers
                straight to WhatsApp.
              </p>
            </Reveal>
            <div className={styles.packagesGrid}>
              {PACKAGES.map((p) => (
                <Reveal
                  key={p.name}
                  className={`${styles.package} ${p.featured ? styles.packageFeatured : ""}`}
                >
                  {p.featured && (
                    <div className={styles.packageBadge}>Most Popular</div>
                  )}
                  <div className={styles.lake}>{p.lake}</div>
                  <h3>{p.name}</h3>
                  <div className={styles.price}>
                    <span className={styles.cur}>TZS</span>
                    <span className={styles.amount}>{p.amount}</span>
                    <span className={styles.per}>/ card</span>
                  </div>
                  <ul>
                    {p.features.map((f) => (
                      <li key={f}>
                        <Check color={p.accent} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <a
                    className={`${styles.btn} ${p.featured ? styles.btnWhatsapp : styles.btnOutline}`}
                    href={waLink(
                      `Hi Datix, I'd like to order the ${p.name} package.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {p.featured && <WhatsAppIcon />}
                    Choose {p.name}
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className={styles.sectionPad} id="faq">
          <div className={styles.container}>
            <Reveal className={styles.sectionHead}>
              <span className={styles.eyebrow}>Good To Know</span>
              <h2>Frequently asked questions</h2>
            </Reveal>
            <div className={styles.faqList}>
              {FAQS.map((item, i) => (
                <Reveal key={item.q}>
                  <FaqItem
                    q={item.q}
                    a={item.a}
                    isOpen={openFaq === i}
                    onToggle={() => setOpenFaq((cur) => (cur === i ? null : i))}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section
          className={`${styles.sectionPad} ${styles.ctaSection}`}
          style={{
            background: "var(--ink-950)",
            borderTop: "1px solid var(--line)",
          }}
        >
          <div
            className={styles.contours}
            aria-hidden="true"
            style={{ opacity: 0.6 }}
          >
            <svg
              className={styles.setA}
              viewBox="0 0 1200 500"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M-20 260 C 180 200, 260 320, 420 250 S 700 140, 860 230 S 1100 300, 1240 210"
                stroke="#3fb6b3"
                strokeWidth="1"
              />
              <path
                d="M-20 130 C 160 90, 240 190, 400 140 S 660 60, 840 130 S 1080 170, 1240 100"
                stroke="#d9a857"
                strokeWidth="1"
                opacity="0.5"
              />
            </svg>
          </div>
          <div
            className={styles.container}
            style={{ position: "relative", zIndex: 1 }}
          >
            <span
              className={styles.eyebrow}
              style={{ justifyContent: "center" }}
            >
              Let&apos;s Get Started
            </span>
            <h2>Ready to send something unforgettable?</h2>
            <p>
              Message us on WhatsApp to get started — we&apos;ll help you pick
              the right package for your event.
            </p>
            <div className={styles.ctaActions}>
              <a
                className={`${styles.btn} ${styles.btnWhatsapp}`}
                href={waLink("Hi Datix, I'd like to order an invitation card.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppIcon />
                Order on WhatsApp · {WHATSAPP_DISPLAY}
              </a>
            </div>
            <div className={styles.ctaSocial}>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
                <InstagramIcon />
                {INSTAGRAM_HANDLE}
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.container} ${styles.footerRow}`}>
          <div className={styles.footerBrand}>
            <DatixLogoMark className="w-4 h-4" />
            <span>© 2026 Datix Solution. All rights reserved.</span>
          </div>
          <nav className={styles.footerNav}>
            {navLinkList}
            <Link href="/find" className="inline-flex items-center gap-1">
              <Search size={13} /> Find My Invitation
            </Link>
            <Link href="/scanner" className="inline-flex items-center gap-1">
              <QrCode size={13} /> Gate Scanner
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
