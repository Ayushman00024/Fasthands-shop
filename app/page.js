"use client";

import { useRouter } from "next/navigation";

const C = {
  amber:        "#F5A623",
  dark:         "#0A0A0A",
  bg:           "#F7F4EF",
  amberBg:      "#FFF0D6",
  blueBg:       "#E6F0FB",
  greenBg:      "#E6F5EE",
  amberIconBg:  "rgba(245,166,35,0.12)",
  greenIconBg:  "rgba(76,175,125,0.12)",
  blueIconBg:   "rgba(91,141,239,0.12)",
  orangeIconBg: "rgba(255,152,0,0.12)",
};

const CATEGORY_SHORTCUTS = [
  { label: "Notes",   emoji: "📄", sub: "Study material",    iconBg: "#FFF0D6" },
  { label: "Books",   emoji: "📚", sub: "Textbooks & more",  iconBg: "#E6F0FB" },
  { label: "Gadgets", emoji: "📱", sub: "Tech & devices",    iconBg: "#E6F5EE" },
  { label: "Home",    emoji: "🏠", sub: "Furniture & decor", iconBg: "#FFF0D6" },
  { label: "Other",   emoji: "📦", sub: "Everything else",   iconBg: "#F4F1EC" },
];

export default function HomePage() {
  const router = useRouter();

  function onTabChange(index) {
    const routes = ["/", "/listing", "/sell", "/profile"];
    router.push(routes[index]);
  }

  function onBrowseCategory(category) {
    router.push(`/listing?category=${encodeURIComponent(category)}`);
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "DM Sans, sans-serif" }}>
      <CompactHero onTabChange={onTabChange} />
      <CategoryShortcutsSection onBrowseCategory={onBrowseCategory} />
      <StatsBar />
      <HowItWorksSection />
      <TrustSection />
      <CTASection onTabChange={onTabChange} />

      <style>{`
        @keyframes meshShift {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        * { box-sizing: border-box; }
        button { font-family: inherit; }
        input { font-family: inherit; }
      `}</style>
    </div>
  );
}

// ── COMPACT HERO ──────────────────────────────────────────────────────────────
function CompactHero({ onTabChange }) {
  return (
    <div style={{
      background: "linear-gradient(135deg, #0A0A0A 0%, #1a0f00 50%, #0A0A0A 100%)",
      backgroundSize: "400% 400%",
      animation: "meshShift 12s ease infinite",
      padding: "28px 20px 24px",
    }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>

        {/* Top row: badge + sell button */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            background: "rgba(245,166,35,0.15)", border: "1px solid rgba(245,166,35,0.3)",
            borderRadius: 20, padding: "5px 12px",
          }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.amber }} />
            <span style={{ color: C.amber, fontSize: 11, fontWeight: 600, letterSpacing: 0.5 }}>
              Live marketplace
            </span>
          </div>
          <button
            onClick={() => onTabChange(2)}
            style={{
              background: C.amber, border: "none", borderRadius: 10,
              padding: "8px 14px", cursor: "pointer",
              display: "flex", alignItems: "center", gap: 6,
              fontSize: 12, fontWeight: 700, color: C.dark,
            }}
          >
            ＋ Sell
          </button>
        </div>

        {/* Headline */}
        <h1 style={{ margin: "0 0 6px", color: "#fff", fontSize: "clamp(22px,5vw,30px)", fontWeight: 800, lineHeight: 1.2, letterSpacing: -0.5 }}>
          Buy & Sell nearby.{" "}
          <span style={{ color: C.amber }}>No scams.</span>
        </h1>
        <p style={{ margin: "0 0 18px", color: "rgba(255,255,255,0.5)", fontSize: 13, lineHeight: 1.5 }}>
          Second-hand marketplace — verified listings, real people.
        </p>

        {/* Search bar */}
        <div
          onClick={() => onTabChange(1)}
          style={{
            display: "flex", alignItems: "center", gap: 10,
            background: "#fff",
            borderRadius: 12, padding: "13px 16px",
            cursor: "pointer",
          }}
        >
          <span style={{ fontSize: 16 }}>🔍</span>
          <span style={{ fontSize: 14, color: "#AAAAAA", flex: 1 }}>
            Search notes, books, gadgets…
          </span>
          <div style={{
            background: C.amber, borderRadius: 8,
            padding: "4px 10px", fontSize: 11, fontWeight: 700, color: C.dark,
          }}>
            Browse
          </div>
        </div>
      </div>
    </div>
  );
}

// ── CATEGORY SHORTCUTS ────────────────────────────────────────────────────────
function CategoryShortcutsSection({ onBrowseCategory }) {
  return (
    <div style={{ background: C.bg, padding: "24px 20px 8px" }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <div style={{
          fontSize: 11, fontWeight: 600, letterSpacing: 1.2,
          color: "#AAAAAA", marginBottom: 14, textTransform: "uppercase",
        }}>
          Shop by category
        </div>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: 10,
        }}>
          {CATEGORY_SHORTCUTS.map(cat => (
            <button
              key={cat.label}
              onClick={() => onBrowseCategory(cat.label)}
              style={{
                background: "#fff",
                borderRadius: 14,
                border: "1.5px solid rgba(0,0,0,0.06)",
                padding: "14px 6px 12px",
                display: "flex", flexDirection: "column",
                alignItems: "center", gap: 6,
                cursor: "pointer",
                transition: "border-color 0.15s, transform 0.12s",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = C.amber;
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = "rgba(0,0,0,0.06)";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              <div style={{
                width: 40, height: 40, borderRadius: 12, background: cat.iconBg,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 20,
              }}>
                {cat.emoji}
              </div>
              <div style={{ fontSize: 11, fontWeight: 600, color: "#1A1A1A", textAlign: "center" }}>
                {cat.label}
              </div>
              <div style={{ fontSize: 9, color: "#999", textAlign: "center", lineHeight: 1.3 }}>
                {cat.sub}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── STATS BAR ─────────────────────────────────────────────────────────────────
function StatsBar() {
  const stats = [
    { value: "Safe",  label: "Meetups" },
    { value: "Free",  label: "To List" },
    { value: "Real",  label: "Profiles" },
    { value: "Zero",  label: "Scams" },
  ];
  return (
    <div style={{
      background: C.dark, padding: "16px",
      display: "flex", justifyContent: "space-around", alignItems: "center",
      margin: "24px 0 0",
    }}>
      {stats.map((s, i) => (
        <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {i > 0 && (
            <div style={{ width: 3, height: 3, borderRadius: "50%", background: "rgba(255,255,255,0.12)" }} />
          )}
          <div style={{ textAlign: "center" }}>
            <div style={{ color: C.amber, fontSize: 14, fontWeight: 800 }}>{s.value}</div>
            <div style={{ color: "rgba(255,255,255,0.38)", fontSize: 9, letterSpacing: 0.5 }}>{s.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── HOW IT WORKS ──────────────────────────────────────────────────────────────
function HowItWorksSection() {
  const steps = [
    { num: "01", icon: "📋", iconBg: C.amberBg, title: "List in 60 seconds",
      desc: "Add a title, photo, price and description. Your listing goes live instantly for free." },
    { num: "02", icon: "💬", iconBg: C.blueBg,  title: "Connect with buyers",
      desc: "Interested buyers reach out via WhatsApp. Chat, negotiate and agree on a price directly." },
    { num: "03", icon: "🤝", iconBg: C.greenBg, title: "Meet & exchange safely",
      desc: "Meet at a safe public spot nearby. Inspect the item, pay in person, done." },
  ];
  return (
    <div style={{
      position: "relative",
      background: C.bg,
      padding: "48px 20px",
      overflow: "hidden",
    }}>
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: "radial-gradient(circle, rgba(0,0,0,0.10) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
        pointerEvents: "none",
      }} />
      <div style={{
        position: "absolute", inset: 0,
        background: `radial-gradient(ellipse 85% 65% at 50% 50%, transparent 35%, ${C.bg} 100%)`,
        pointerEvents: "none",
      }} />

      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ background: "rgba(245,166,35,0.12)", borderRadius: 20, padding: "5px 12px" }}>
          <span style={{ color: C.amber, fontSize: 10, fontWeight: 500, letterSpacing: 1.5 }}>HOW IT WORKS</span>
        </div>
        <div style={{ height: 12 }} />
        <h2 style={{ margin: 0, textAlign: "center", fontSize: "clamp(20px,4vw,26px)", fontWeight: 800, color: C.dark, lineHeight: 1.2, letterSpacing: -0.5 }}>
          Simple. Safe. Free.
        </h2>
        <div style={{ height: 32 }} />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center", width: "100%", maxWidth: 960 }}>
          {steps.map(s => (
            <div key={s.num} style={{
              flex: "1 1 240px", maxWidth: 300, background: "#fff",
              borderRadius: 16, border: "1px solid rgba(0,0,0,0.06)",
              boxShadow: "0 2px 12px rgba(0,0,0,0.04)", padding: 18,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 10, background: s.iconBg,
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18,
                }}>{s.icon}</div>
                <span style={{ fontSize: 12, color: "rgba(0,0,0,0.10)", fontWeight: 500 }}>{s.num}</span>
              </div>
              <div style={{ height: 12 }} />
              <div style={{ fontSize: 14, fontWeight: 700, color: C.dark }}>{s.title}</div>
              <div style={{ height: 4 }} />
              <div style={{ fontSize: 12, color: "rgba(0,0,0,0.45)", lineHeight: 1.55 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── TRUST SECTION ─────────────────────────────────────────────────────────────
function TrustSection() {
  const items = [
    { icon: "✅", iconBg: C.amberIconBg,  title: "Verified profiles",
      desc: "Every user signs in with Google. Real identities, no anonymous strangers." },
    { icon: "📸", iconBg: C.blueIconBg,   title: "Photo proof before you meet",
      desc: "Ask sellers for extra photos or a quick video call to verify the item condition." },
    { icon: "📍", iconBg: C.greenIconBg,  title: "Safe meetup spots",
      desc: "Always meet in busy public areas — cafes, malls, or other busy public spots." },
    { icon: "⭐", iconBg: C.orangeIconBg, title: "Ratings after every deal",
      desc: "Both parties rate each other. Bad actors are pushed down automatically.", isLast: true },
  ];
  return (
    <div style={{ background: C.dark, padding: "40px 20px" }}>
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        <h2 style={{ margin: 0, textAlign: "center", fontSize: "clamp(18px,4vw,24px)", fontWeight: 800, color: "#fff", letterSpacing: -0.3 }}>
          Built for trust
        </h2>
        <p style={{ textAlign: "center", fontSize: 12, color: "rgba(255,255,255,0.38)", marginTop: 6 }}>
          Every feature designed to keep you safe
        </p>
        <div style={{ height: 28 }} />
        {items.map(item => (
          <div key={item.title} style={{
            display: "flex", gap: 14, alignItems: "flex-start", padding: "14px 0",
            borderBottom: item.isLast ? "none" : "1px solid rgba(255,255,255,0.06)",
          }}>
            <div style={{
              width: 38, height: 38, borderRadius: 10, flexShrink: 0,
              background: item.iconBg,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16,
            }}>{item.icon}</div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>{item.title}</div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.38)", lineHeight: 1.5, marginTop: 2 }}>{item.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── CTA SECTION ───────────────────────────────────────────────────────────────
function CTASection({ onTabChange }) {
  return (
    <div style={{
      position: "relative",
      background: C.bg,
      padding: "44px 24px",
      textAlign: "center",
      overflow: "hidden",
    }}>
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: "repeating-linear-gradient(135deg, rgba(245,166,35,0.06) 0px, rgba(245,166,35,0.06) 1px, transparent 1px, transparent 24px)",
        pointerEvents: "none",
      }} />
      <div style={{
        position: "absolute", inset: 0,
        background: `radial-gradient(ellipse 70% 80% at 50% 50%, ${C.bg} 40%, transparent 100%)`,
        pointerEvents: "none",
      }} />

      <div style={{ position: "relative", zIndex: 1 }}>
        <div style={{
          width: 52, height: 52, borderRadius: "50%",
          background: "rgba(245,166,35,0.12)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 24, margin: "0 auto",
        }}>⚡</div>
        <div style={{ height: 14 }} />
        <h2 style={{ margin: 0, fontSize: "clamp(18px,4vw,24px)", fontWeight: 800, color: C.dark, letterSpacing: -0.4 }}>
          Got something to sell?
        </h2>
        <div style={{ height: 6 }} />
        <p style={{ margin: 0, fontSize: 13, color: "rgba(0,0,0,0.45)", lineHeight: 1.6 }}>
          List for free in under a minute.<br />
          Reach hundreds of buyers near you.
        </p>
        <div style={{ height: 22 }} />
        <button
          onClick={() => onTabChange(2)}
          style={{
            background: C.dark, border: "none", borderRadius: 12,
            padding: "14px 28px", cursor: "pointer",
            display: "inline-flex", alignItems: "center", gap: 8,
            fontSize: 14, fontWeight: 700, color: "#fff",
          }}
        >
          <span style={{ color: C.amber }}>＋</span> Post your first listing
        </button>
        <div style={{ height: 12 }} />
        <p style={{ margin: 0, fontSize: 11, color: "rgba(0,0,0,0.26)" }}>
          Free forever
        </p>
      </div>
    </div>
  );
}