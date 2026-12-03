import React from "react";
import { useSeo } from "../lib/seo";
import { Link } from "react-router-dom";
import { MapPin, Clock, MessageCircle, Package, Shield, Phone, ArrowRight, Navigation, History, Gem, Hammer, Coins, Globe, Quote } from "lucide-react";
import { SHOP, whatsappLink } from "../lib/shopInfo";
import { useSiteImages } from "../lib/siteImages";
import "../styles/home.css";
import "../styles/info.css";


// Quick facts beside the story
const FACTS = [
  { value: "Three", label: "Generations of craftsmanship" },
  { value: "Handmade", label: "Statues & Silver Choecha" },
  { value: "Worldwide", label: "Manufacturing & export" },
];

// What makes our pieces good value
const PROMISE = [
  {
    Icon: History,
    title: "Three Generations",
    text: "A proud legacy of experience, handed down and refined through three generations of our family.",
  },
  {
    Icon: Gem,
    title: "Premium Materials",
    text: "Only premium-quality materials go into every statue and Silver Choecha we make.",
  },
  {
    Icon: Hammer,
    title: "Skilled Handmade Artistry",
    text: "Each piece is crafted by hand with dedication, precision and passion.",
  },
  {
    Icon: Coins,
    title: "Competitive Pricing",
    text: "Exceptional craftsmanship at a reasonable price, so every piece offers outstanding value.",
  },
];

// Some of the countries our pieces go to
const COUNTRIES = ["Bhutan", "Australia", "USA", "Canada"];

const PROCESS = [
  {
    title: "Material Selection",
    text: "We source only the finest silver, copper and bronze, ensuring purity and quality before the crafting process begins.",
  },
  {
    title: "Sacred Crafting",
    text: "Master artisans use traditional tools and techniques passed down through generations. Each piece is shaped with intention and devotion.",
  },
  {
    title: "Finishing & Care",
    text: "Finished pieces are gilded, polished or oxidized as required, checked carefully and packaged for their journey to you.",
  },
];

// What the shop actually sells, matching the product categories
const COLLECTIONS = [
  {
    eyebrow: "Customized · Fine craftsmanship",
    title: "Silver & Choecha",
    text: "Authentic Silver Choecha and silver pieces, customized to your weight, size and design. Experienced hands, fine craftsmanship and exquisite designs.",
    link: "/products?categoryName=Silver%20Crafts",
    cta: "Shop silver",
  },
  {
    eyebrow: "Any size · Custom made",
    title: "Statues",
    text: "Every category of statue, from the Buddha and bodhisattvas to deities and protectors, in any size, in silver, gold finishes, copper and bronze, or custom made to your request.",
    link: "/products",
    cta: "Shop statues",
  },
  {
    eyebrow: "Handcrafted",
    title: "Jewellery & Ornaments",
    text: "Handcrafted jewellery and ornaments, made with the same care and traditional skill as our statues.",
    link: "/contact",
    cta: "Ask about jewellery",
  },
];

const WHY = [
  {
    Icon: Shield,
    title: "Clear, Fair Pricing",
    text: "Silver prices follow the published daily rate, and we confirm the final price with you before you pay.",
  },
  {
    Icon: Package,
    title: "Secure Packaging",
    text: "Every piece is carefully packed so your statue or ornament arrives safely.",
  },
  {
    Icon: MessageCircle,
    title: "Personal Guidance",
    text: "Our team helps you choose the right piece and explains its meaning and tradition.",
  },
];

const muted = { color: "var(--wc-ink-muted)" };

const SectionHeading = ({ eyebrow, title, accent, text, center = true }) => (
  <div className={`mb-10 ${center ? "text-center" : ""}`}>
    <span className="wc-eyebrow">{eyebrow}</span>
    <h2 className="text-3xl sm:text-4xl mt-2">
      {title} {accent && <span className="wc-accent">{accent}</span>}
    </h2>
    {text && (
      <p className={`mt-3 text-base sm:text-lg ${center ? "max-w-2xl mx-auto" : ""}`} style={muted}>
        {text}
      </p>
    )}
  </div>
);

// One collage photo; empty until the page knows which photo the admin chose
const Photo = ({ image, className }) => (
  <div className={`wc-photo ${className}`}>{image.src && <img src={image.src} alt={image.alt} />}</div>
);

const AboutUsPage = () => {
  const photo = useSiteImages();
  const heroBackground = photo("about-hero-background").src;
  useSeo({
    title: "About Us: Three Generations of Craftsmanship",
    description:
      "Welcome Craft Center has three generations of experience making high-quality handmade statues and authentic Silver Choecha in Patan, Nepal, and exports them to customers worldwide.",
    path: "/about",
  });
  const chatUrl = whatsappLink("Hello! I'd like to know more about Welcome Craft Center and your Buddhist handicrafts.");

  return (
    <div className="wc-page wc-light-page min-h-screen">
      {/* Hero */}
      {/* Same size as the Contact page banner */}
      <section className="wc-hero wc-info-hero px-4 sm:px-6 py-16 lg:py-20" style={heroBackground ? { backgroundImage: `url(${heroBackground})` } : undefined}>
        <div className="container mx-auto max-w-3xl">
          <span className="wc-eyebrow" style={{ color: "var(--wc-gold)" }}>
            Welcome Craft Center · Patan, Lalitpur
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl leading-tight mt-3 mb-5">
            About <span className="wc-accent">Us</span>
          </h1>
          {/* Slightly wider than the column, so it stays on one line like the Contact banner's */}
          <p className="text-base sm:text-lg lg:-mx-16">Where generations of traditional craftsmanship meet exceptional quality and timeless artistry.</p>
        </div>
      </section>

      {/* Story */}
      <section className="px-4 sm:px-6 py-16 lg:py-20">
        <div className="container mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <SectionHeading eyebrow="Who we are" title="Our" accent="Story" center={false} />
            <div className="space-y-5 text-base sm:text-lg leading-relaxed -mt-4" style={muted}>
              <p>
                Welcome to Welcome Craft Center, where generations of traditional craftsmanship meet exceptional quality and timeless
                artistry.
              </p>
              <p>
                With a proud legacy of three generations of experience, we specialize in manufacturing high-quality handmade statues and
                authentic Silver Choecha, crafted with dedication, precision, and passion.
              </p>
              <p>
                Every piece reflects our commitment to preserving traditional artistry while maintaining the highest standards of
                quality.
              </p>
            </div>
            <dl className="wc-about-facts">
              {FACTS.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <Photo image={photo("about-story-1")} className="h-56" />
              <Photo image={photo("about-story-2")} className="h-40" />
            </div>
            <div className="mt-8">
              <Photo image={photo("about-story-3")} className="h-72" />
            </div>
          </div>
        </div>
      </section>

      {/* Export */}
      <section className="wc-dark wc-on-dark px-4 sm:px-6 py-16 lg:py-20">
        <div className="container mx-auto grid lg:grid-cols-5 gap-10 items-center">
          <div className="lg:col-span-3">
            <span className="wc-eyebrow">Manufacturing &amp; export</span>
            <h2 className="text-3xl sm:text-4xl mt-2 mb-4">
              Crafted in Patan, <span className="wc-accent">Delivered Worldwide</span>
            </h2>
            <p className="text-base sm:text-lg leading-relaxed" style={{ color: "var(--wc-on-dark-muted)" }}>
              As an established manufacturing and export company, we proudly deliver our handcrafted products to customers across the
              globe, including Bhutan, Australia, the USA, Canada, and many other countries.
            </p>
          </div>
          <ul className="lg:col-span-2 flex flex-wrap gap-3 lg:justify-end" aria-label="Some of the countries we deliver to">
            {COUNTRIES.map((c) => (
              <li key={c} className="wc-country-chip">
                <MapPin size={14} aria-hidden="true" /> {c}
              </li>
            ))}
            <li className="wc-country-chip wc-more">
              <Globe size={14} aria-hidden="true" /> And many more
            </li>
          </ul>
        </div>
      </section>

      {/* What we make */}
      <section className="px-4 sm:px-6 py-16 lg:py-20" style={{ backgroundColor: "var(--wc-cream-light)" }}>
        <div className="container mx-auto">
          <SectionHeading
            eyebrow="The collection"
            title="What We"
            accent="Make"
            text="Silver Choecha, statues of every kind and handcrafted jewellery, in silver, gold finishes, copper and bronze"
          />
          <div className="grid md:grid-cols-3 gap-6">
            {COLLECTIONS.map((c) => (
              <Link key={c.title} to={c.link} className="wc-info-card wc-paper group flex flex-col">
                <span className="wc-count">{c.eyebrow}</span>
                <h3 className="text-2xl mt-2 mb-3">{c.title}</h3>
                <p className="text-sm leading-relaxed mb-4" style={muted}>
                  {c.text}
                </p>
                {/* At the bottom of every card, so the three line up */}
                <span className="mt-auto inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest" style={{ color: "var(--wc-maroon)" }}>
                  {c.cta} <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="px-4 sm:px-6 py-16 lg:py-20">
        <div className="container mx-auto">
          <SectionHeading
            eyebrow="Our promise"
            title="Exceptional Craftsmanship,"
            accent="Reasonable Price"
            text="We believe exceptional craftsmanship should come at a reasonable price. That is why we combine premium-quality materials, skilled handmade artistry and competitive pricing to bring you products that truly offer outstanding value."
          />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PROMISE.map(({ Icon, title, text }) => (
              <div key={title} className="wc-info-card text-center">
                <div className="wc-icon-circle mx-auto mb-4">
                  <Icon size={22} />
                </div>
                <h3 className="text-xl mb-2">{title}</h3>
                <p className="text-sm leading-relaxed" style={muted}>
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="wc-dark wc-on-dark px-4 sm:px-6 py-16 lg:py-20">
        <div className="container mx-auto">
          <div className="text-center mb-10">
            <span className="wc-eyebrow">From metal to shrine</span>
            <h2 className="text-3xl sm:text-4xl mt-2">
              Our Craftsmanship <span className="wc-accent">Process</span>
            </h2>
            <p className="mt-3 text-base sm:text-lg max-w-2xl mx-auto" style={{ color: "var(--wc-on-dark-muted)" }}>
              From raw materials to sacred artifacts — a journey of devotion and skill
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {PROCESS.map((step, i) => (
              <div key={step.title} className="wc-step-card">
                <div className="wc-step-number mb-4">{String(i + 1).padStart(2, "0")}</div>
                <h3 className="text-xl mb-2">{step.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--wc-on-dark-muted)" }}>
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why us */}
      <section className="px-4 sm:px-6 py-16 lg:py-20">
        <div className="container mx-auto">
          <SectionHeading eyebrow="Buying from us" title="Why Choose" accent="Welcome Craft Center" />
          <div className="grid md:grid-cols-3 gap-6">
            {WHY.map(({ Icon, title, text }) => (
              <div key={title} className="wc-info-card text-center">
                <div className="wc-icon-circle wc-gold mx-auto mb-4">
                  <Icon size={22} />
                </div>
                <h3 className="text-xl mb-2">{title}</h3>
                <p className="text-sm leading-relaxed" style={muted}>
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing words */}
      <section className="px-4 sm:px-6 pb-16 lg:pb-20">
        <figure className="wc-about-quote container mx-auto">
          <Quote size={28} aria-hidden="true" className="wc-about-quote-mark" />
          <blockquote>
            Whether you are looking for beautifully handcrafted statues or exquisite Silver Choecha, you will discover{" "}
            <span className="wc-accent">quality, authenticity, and trust</span> in every creation.
          </blockquote>
          <figcaption>Welcome Craft Center · Patan, Lalitpur</figcaption>
        </figure>
      </section>

      {/* Visit / contact */}
      <section className="px-4 sm:px-6 pb-16 lg:pb-20">
        <div className="container mx-auto">
          <div className="wc-info-card wc-paper sm:p-8">
            <div className="grid md:grid-cols-2 gap-10 items-center">
              <div className="space-y-5">
                <div>
                  <span className="wc-eyebrow">Come and see</span>
                  <h2 className="text-3xl sm:text-4xl mt-2">
                    Visit Our <span className="wc-accent">Shop</span>
                  </h2>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin size={18} className="mt-1 flex-shrink-0" style={{ color: "var(--wc-gold-deep)" }} />
                  <p style={muted}>
                    {SHOP.addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                    <a href={SHOP.mapsUrl} target="_blank" rel="noopener noreferrer" className="wc-info-link inline-flex items-center gap-1 mt-1 text-sm">
                      <Navigation size={13} /> Get directions
                    </a>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Clock size={18} className="flex-shrink-0" style={{ color: "var(--wc-gold-deep)" }} />
                  <p style={muted}>{SHOP.hours}</p>
                </div>
                {SHOP.phone && (
                  <div className="flex items-center gap-3">
                    <Phone size={18} className="flex-shrink-0" style={{ color: "var(--wc-gold-deep)" }} />
                    <a href={SHOP.phoneHref} className="wc-info-link">
                      {SHOP.phone}
                    </a>
                  </div>
                )}
              </div>
              <div className="space-y-3">
                <Link to="/products" className="wc-btn wc-btn-primary w-full">
                  <Package size={15} />
                  Browse our collection
                </Link>
                <Link to="/contact" className="wc-btn wc-btn-soft w-full">
                  Contact us
                </Link>
                {chatUrl && (
                  <a href={chatUrl} target="_blank" rel="noreferrer" className="wc-btn wc-btn-whatsapp w-full">
                    <MessageCircle size={15} />
                    Chat on WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutUsPage;
