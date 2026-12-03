import React, { useState } from "react";
import { storeJsonLd, useSeo } from "../lib/seo";
import { Link } from "react-router-dom";
import { MapPin, Phone, Mail, Clock, Send, Share2, CheckCircle, Navigation, Plus, Tag, User } from "lucide-react";
import { SHOP, whatsappLink } from "../lib/shopInfo";
import WeChatButton from "./shop/WeChatContact";
import SocialLinks from "./shop/SocialLinks";
import "../styles/home.css";
import "../styles/info.css";

const HERO_IMAGE = `${process.env.PUBLIC_URL}/images/image.png`;

const TOPICS = [
  "General question",
  "Custom order",
  "An order I've placed",
  "Visiting the shop",
  "Wholesale or bulk order",
];

// Questions customers ask, followed by how ordering and pricing work on the site
const FAQS = [
  {
    q: "What products does Welcome Craft Center offer?",
    a: "We specialize in premium handmade statues and traditional Silver Choecha, crafted with exceptional skill and care.",
  },
  {
    q: "How many years of experience do you have?",
    a: "We proudly carry forward three generations of traditional craftsmanship and expertise.",
  },
  {
    q: "Do you offer international shipping?",
    a: "Yes! We export our products to Bhutan, Australia, the USA, Canada, and many other countries worldwide.",
  },
  {
    q: "Are your products handmade?",
    a: "Yes! Our products are carefully handcrafted by skilled artisans, preserving traditional techniques and artistic excellence.",
  },
  {
    q: "Do you offer reasonable prices?",
    a: "Absolutely! As the manufacturers of our own products, we offer premium quality and fine craftsmanship at reasonable rates.",
  },
  {
    q: "Can I place bulk or wholesale orders?",
    a: "Absolutely! We welcome both B2B (Business-to-Business) and B2C (Business-to-Consumer) orders. Whether you are a wholesaler, retailer, or individual customer, we are ready to serve you with the best quality and competitive prices.",
  },
  {
    q: "Can I request customized designs?",
    a: "Yes! We are happy to discuss custom designs based on your preferences and requirements. For custom silver pieces you can also choose the weight, size and design right on the product page, which shows the production time too.",
  },
  {
    q: "How can I place an order?",
    a: "Simply contact us through our website, phone, or social media. Our team will be happy to assist you. You can also add pieces to your cart and place the order here; we then contact you to confirm it.",
  },
  {
    q: "Do you guarantee product quality?",
    a: "Quality is our priority. Every product is crafted with care and attention to detail to meet our quality standards.",
  },
  {
    q: "Why should I choose Welcome Craft Center?",
    a: "Three generations of experience, authentic craftsmanship, premium quality, reasonable prices, and trusted international service make us your ideal choice.",
  },
  {
    q: "How are silver prices worked out?",
    a: "Silver pieces are priced per tola: the day's silver rate plus a making charge, multiplied by the weight in tola. The rate is shown on every silver product, and the final price is confirmed with you before you pay.",
  },
  {
    q: "How do I pay?",
    a: "There is no online payment yet. After you place an order, our team contacts you to confirm availability, the final price, payment and delivery.",
    soon: [
      "We also plan to add online payment through connectIPS or a similar payment platform in the future.",
    ],
  },
  {
    q: "Which gold finishes do you offer?",
    a: "Oxidized, color, half gold and full gold. Full gold pieces are either electroplated or fire gold plated. Each product shows its finish; ask us if you'd like a piece in a different finish.",
  },
];

// The FAQ for search engines, so answers can show in search results
const faqJsonLd = {
  "@type": "FAQPage",
  mainEntity: FAQS.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
};

const EMPTY = { name: "", contact: "", topic: TOPICS[0], message: "" };

function InfoCard({ Icon, title, children }) {
  return (
    <div className="wc-info-card flex items-start gap-4">
      <div className="wc-icon-circle">
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <h2 className="wc-panel-title mb-1.5">{title}</h2>
        <div className="text-sm space-y-1" style={{ color: "var(--wc-ink-muted)" }}>
          {children}
        </div>
      </div>
    </div>
  );
}

const ContactPage = () => {
  useSeo({
    title: "Contact & Visit the Shop",
    description: `Visit Welcome Craft Center on ${SHOP.addressLines.join(", ")}, or contact us about statues, custom silver orders and delivery. Open ${SHOP.hours}.`,
    path: "/contact",
    jsonLd: [storeJsonLd(), faqJsonLd],
  });
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);

  const canSend = Boolean(SHOP.whatsapp || SHOP.email);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
    setSent(false);
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Please tell us your name";
    if (!form.contact.trim()) e.contact = "Please add a phone number or email so we can reply";
    if (form.message.trim().length < 5) e.message = "Please write your message";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const composed = () =>
    `Hello Welcome Craft Center,\n\nTopic: ${form.topic}\n\n${form.message.trim()}\n\n— ${form.name.trim()} (${form.contact.trim()})`;

  // Messages go out through WhatsApp (preferred) or the visitor's email app
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const url = SHOP.whatsapp
      ? whatsappLink(composed())
      : `mailto:${SHOP.email}?subject=${encodeURIComponent(`${form.topic} — ${form.name.trim()}`)}&body=${encodeURIComponent(composed())}`;
    window.open(url, SHOP.whatsapp ? "_blank" : "_self");
    setSent(true);
  };

  const fieldClass = (name, extra = "") => `input-field w-full ${extra} ${errors[name] ? "wc-invalid" : ""}`;
  const errorText = (name) =>
    errors[name] && (
      <p id={`contact-${name}-error`} className="wc-field-error">
        {errors[name]}
      </p>
    );
  const describedBy = (name) => (errors[name] ? `contact-${name}-error` : undefined);

  return (
    <div className="wc-page wc-light-page min-h-screen">
      <section className="wc-hero wc-info-hero px-4 sm:px-6 py-16 lg:py-20" style={{ backgroundImage: `url(${HERO_IMAGE})` }}>
        <div className="container mx-auto max-w-3xl">
          <span className="wc-eyebrow" style={{ color: "var(--wc-gold)" }}>
            We're here to help
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl leading-tight mt-3 mb-5">
            Contact <span className="wc-accent">Us</span>
          </h1>
          <p className="text-base sm:text-lg">Questions about a statue, a custom order or visiting the shop? We're happy to help.</p>
        </div>
      </section>

      <div className="container mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="grid lg:grid-cols-5 gap-8 items-start lg:items-stretch">
          {/* Details */}
          {/* On wide screens the cards spread to the height of the form beside them */}
          <div className="lg:col-span-2 flex flex-col gap-4 lg:justify-between">
            <InfoCard Icon={MapPin} title="Visit our shop">
              {SHOP.addressLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              <p className="inline-flex items-center gap-1.5 pt-1">
                <Clock size={13} aria-hidden="true" /> {SHOP.hours}
              </p>
              <a href={SHOP.mapsUrl} target="_blank" rel="noopener noreferrer" className="wc-info-link flex items-center gap-1 pt-1">
                <Navigation size={13} /> Get directions
              </a>
            </InfoCard>

            {/* Phone, WhatsApp and WeChat together, one row each */}
            {(SHOP.phone || SHOP.whatsapp || SHOP.wechat.id) && (
              <InfoCard Icon={Phone} title="Call or message us">
                <dl className="wc-contact-rows">
                  {SHOP.phone && (
                    <div>
                      <dt>Call</dt>
                      <dd>
                        <a href={SHOP.phoneHref} className="wc-info-link">
                          {SHOP.phone}
                        </a>
                      </dd>
                    </div>
                  )}
                  {SHOP.whatsapp && (
                    <div>
                      <dt>WhatsApp</dt>
                      <dd>
                        <a href={whatsappLink()} target="_blank" rel="noreferrer" className="wc-info-link">
                          {SHOP.whatsapp.startsWith("977") ? `+977 ${SHOP.whatsapp.slice(3)}` : `+${SHOP.whatsapp}`}
                        </a>
                        <span className="wc-contact-note">Photos or questions welcome</span>
                      </dd>
                    </div>
                  )}
                  {SHOP.wechat.id && (
                    <div>
                      <dt>WeChat</dt>
                      <dd>
                        <WeChatButton className="wc-info-link">{SHOP.wechat.display}</WeChatButton>
                        <span className="wc-contact-note">Tap for how to add us</span>
                      </dd>
                    </div>
                  )}
                </dl>
              </InfoCard>
            )}

            <InfoCard Icon={Share2} title="Follow us">
              <p className="mb-3">New pieces, workshop photos and offers.</p>
              <SocialLinks />
            </InfoCard>

            {SHOP.email && (
              <InfoCard Icon={Mail} title="Email">
                <a href={`mailto:${SHOP.email}`} className="wc-info-link break-all">
                  {SHOP.email}
                </a>
              </InfoCard>
            )}
          </div>

          {/* Message form */}
          <div className="lg:col-span-3">
            <div className="wc-panel" style={{ padding: "1.75rem" }}>
              <span className="wc-eyebrow">Write to us</span>
              <h2 className="text-2xl sm:text-3xl mt-2 mb-1">
                Send us a <span className="wc-accent">message</span>
              </h2>
              <p className="text-sm mb-6" style={{ color: "var(--wc-ink-muted)" }}>
                {SHOP.whatsapp
                  ? "Your message opens in WhatsApp, ready to send."
                  : SHOP.email
                  ? "Your message opens in your email app, ready to send."
                  : "Please call or visit us — online messages aren't set up yet."}
              </p>

              {sent && (
                <div className="wc-alert wc-alert-success mb-5" role="status">
                  <CheckCircle size={18} className="flex-shrink-0" />
                  <p>
                    Your message is ready in {SHOP.whatsapp ? "WhatsApp" : "your email app"} — press send there. If nothing opened,
                    check that pop-ups are allowed{SHOP.phone ? ` or call us on ${SHOP.phone}` : ""}.
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="wc-field-label">
                      Your name <span aria-hidden="true">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="contact-name"
                        autoComplete="name"
                        value={form.name}
                        onChange={set("name")}
                        aria-invalid={!!errors.name}
                        aria-describedby={describedBy("name")}
                        className={fieldClass("name", "pl-10")}
                      />
                      <User size={16} className="wc-field-icon" aria-hidden="true" />
                    </div>
                    {errorText("name")}
                  </div>
                  <div>
                    <label htmlFor="contact-reply" className="wc-field-label">
                      Phone or email <span aria-hidden="true">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="contact-reply"
                        value={form.contact}
                        onChange={set("contact")}
                        placeholder="So we can reply"
                        aria-invalid={!!errors.contact}
                        aria-describedby={describedBy("contact")}
                        className={fieldClass("contact", "pl-10")}
                      />
                      <Phone size={16} className="wc-field-icon" aria-hidden="true" />
                    </div>
                    {errorText("contact")}
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-topic" className="wc-field-label">
                    Topic
                  </label>
                  <div className="relative">
                    <select id="contact-topic" value={form.topic} onChange={set("topic")} className="input-field w-full pl-10">
                      {TOPICS.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                    <Tag size={16} className="wc-field-icon" aria-hidden="true" />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="wc-field-label">
                    Message <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={form.message}
                    onChange={set("message")}
                    aria-invalid={!!errors.message}
                    aria-describedby={describedBy("message")}
                    placeholder={
                      form.topic === "Custom order"
                        ? "Which deity or design, roughly what size or weight, and when you need it"
                        : "How can we help?"
                    }
                    className={fieldClass("message", "resize-none")}
                  />
                  {errorText("message")}
                </div>

                <button
                  type="submit"
                  disabled={!canSend}
                  className={`wc-btn w-full ${SHOP.whatsapp ? "wc-btn-whatsapp" : "wc-btn-primary"}`}
                  style={{ padding: "1rem 1.5rem" }}
                >
                  <Send size={15} />
                  {SHOP.whatsapp ? "Send on WhatsApp" : "Send by email"}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* FAQ */}
        <section className="mt-16 lg:mt-20 max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <span className="wc-eyebrow">Good to know</span>
            <h2 className="text-3xl sm:text-4xl mt-2">
              Frequently Asked <span className="wc-accent">Questions</span>
            </h2>
          </div>
          <div className="space-y-3">
            {FAQS.map(({ q, a, soon }) => (
              <details key={q} className="wc-faq">
                <summary>
                  {q}
                  <span className="wc-faq-toggle" aria-hidden="true">
                    <Plus size={14} />
                  </span>
                </summary>
                <div className="wc-faq-body space-y-3">
                  <p>{a}</p>
                  {soon && (
                    <div className="wc-panel space-y-2" style={{ padding: "1rem" }}>
                      <span className="wc-soon">Coming soon</span>
                      <ul className="list-disc pl-5 space-y-1">
                        {soon.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </details>
            ))}
          </div>
          <p className="text-center text-sm mt-8" style={{ color: "var(--wc-ink-muted)" }}>
            Want to know more about us? Read{" "}
            <Link to="/about" className="wc-info-link">
              our story
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
};

export default ContactPage;
