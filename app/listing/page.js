"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { db } from "@/lib/firebase";
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
} from "firebase/firestore";

// ── DESIGN TOKENS ─────────────────────────────────────────────────────────────
const T = {
  // Palette
  navy:       "#0D1B2A",
  navyMid:    "#162336",
  navyLight:  "rgba(255,255,255,0.06)",
  saffron:    "#E8890C",
  saffronBg:  "rgba(232,137,12,0.12)",
  bg:         "#F7F4EF",
  surface:    "#FFFFFF",
  border:     "rgba(0,0,0,0.07)",
  textPrimary:"#0D1B2A",
  textSub:    "#6B7280",
  textMuted:  "#9CA3AF",
  mint:       "#0B7A63",
  mintBg:     "rgba(11,122,99,0.08)",
  blue:       "#1D5FA6",
  blueBg:     "rgba(29,95,166,0.09)",
  red:        "#C0392B",

  // Condition stripe colors
  condNew:    "#0B7A63",
  condGood:   "#1D5FA6",
  condFair:   "#E8890C",
  condWorn:   "#9CA3AF",

  // Radii
  rCard:      "14px",
  rPill:      "10px",
  rInput:     "12px",

  // Font
  font:       "'Inter', 'DM Sans', system-ui, sans-serif",
};

const CATEGORIES = [
  { label: "All",     emoji: "✦",  color: T.navy },
  { label: "Notes",   emoji: "📄", color: "#6C47FF" },
  { label: "Books",   emoji: "📚", color: T.mint },
  { label: "Gadgets", emoji: "📱", color: T.blue },
  { label: "Home",    emoji: "🏠", color: T.saffron },
  { label: "Other",   emoji: "📦", color: T.textSub },
];

const CONDITION_COLORS = {
  New:  T.condNew,
  Good: T.condGood,
  Fair: T.condFair,
  Worn: T.condWorn,
};

const DISTANCE_FILTERS = [
  { label: "Nearest", emoji: "📍", min: null, max: null },
  { label: "0–10 km",  emoji: null, min: 0,   max: 10 },
  { label: "10–20 km", emoji: null, min: 10,  max: 20 },
  { label: "20–50 km", emoji: null, min: 20,  max: 50 },
  { label: "50+ km",   emoji: null, min: 50,  max: Infinity },
];

// ── UTILS ─────────────────────────────────────────────────────────────────────
function timeAgo(ts) {
  if (!ts?.toDate) return "";
  const diffMs = Date.now() - ts.toDate().getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return ts.toDate().toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function distanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(km) {
  if (km == null) return null;
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

function seededRandom(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h % 1000) / 1000;
}

function applyFilters(withDistance, { search, category, distanceFilter, userLoc, locStatus }) {
  const term = search.trim().toLowerCase();
  let rows = withDistance.filter(it => {
    if (it.isSold) return false;
    if (category !== "All" && it.category !== category) return false;
    if (term) {
      const hay = `${it.title || ""} ${it.description || ""}`.toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  if (userLoc && distanceFilter !== "Nearest") {
    const bucket = DISTANCE_FILTERS.find(f => f.label === distanceFilter);
    if (bucket) {
      rows = rows.filter(it => {
        if (it._distanceKm == null) return false;
        return it._distanceKm >= bucket.min && it._distanceKm < bucket.max;
      });
    }
  }

  const noLoc = locStatus === "denied" || (locStatus === "idle" && distanceFilter !== "Nearest" && !userLoc);
  rows = [...rows].sort((a, b) => {
    if (noLoc) return seededRandom(a.id) - seededRandom(b.id);
    const da = a._distanceKm, db_ = b._distanceKm;
    if (da == null && db_ == null) return 0;
    if (da == null) return 1;
    if (db_ == null) return -1;
    return da - db_;
  });

  return rows;
}

// ── INNER COMPONENT ───────────────────────────────────────────────────────────
function BrowseItemsInner({ onOpenItem }) {
  const searchParams = useSearchParams();

  const [items,          setItems]          = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState(null);
  const [search,         setSearch]         = useState("");
  const [category,       setCategory]       = useState(searchParams.get("category") || "All");
  const [distanceFilter, setDistanceFilter] = useState("Nearest");
  const [userLoc,        setUserLoc]        = useState(null);
  const [locStatus,      setLocStatus]      = useState("idle");
  const [safetyOpen,     setSafetyOpen]     = useState(false);

  useEffect(() => {
    const q = query(collection(db, "items"), orderBy("createdAt", "desc"), limit(100));
    return onSnapshot(q,
      snap => { setItems(snap.docs.map(d => ({ id: d.id, ...d.data() }))); setLoading(false); },
      err  => { console.error(err); setError("Couldn't load listings. Pull down to retry."); setLoading(false); }
    );
  }, []);

  function requestLocation() {
    if (!navigator.geolocation) { setLocStatus("denied"); return; }
    setLocStatus("loading");
    navigator.geolocation.getCurrentPosition(
      pos => { setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocStatus("granted"); },
      ()  => setLocStatus("denied"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function handleDistanceFilterClick(label) {
    setDistanceFilter(label);
    if (locStatus === "idle") requestLocation();
  }

  const withDistance = useMemo(() =>
    items.map(it => {
      const loc = it.location;
      const hasLoc = loc && typeof loc.latitude === "number" && typeof loc.longitude === "number";
      const dist = userLoc && hasLoc
        ? distanceKm(userLoc.lat, userLoc.lng, loc.latitude, loc.longitude)
        : null;
      return { ...it, _distanceKm: dist };
    }),
    [items, userLoc]
  );

  const filtered = useMemo(() =>
    applyFilters(withDistance, { search, category, distanceFilter, userLoc, locStatus }),
    [withDistance, search, category, distanceFilter, userLoc, locStatus]
  );

  const activeCat = CATEGORIES.find(c => c.label === category) || CATEGORIES[0];

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: T.font }}>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
        *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
        input,button{font-family:inherit;}
        ::-webkit-scrollbar{display:none;}

        .cat-pill { transition: background 0.15s, border-color 0.15s, color 0.15s; }
        .cat-pill:active { transform: scale(0.96); }

        .dist-pill { transition: background 0.15s, border-color 0.15s; }
        .dist-pill:active { transform: scale(0.96); }

        .item-card {
          transition: transform 0.15s, box-shadow 0.15s;
          animation: fadeUp 0.25s ease both;
        }
        .item-card:active { transform: scale(0.97); box-shadow: none !important; }
        @media (hover: hover) {
          .item-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(13,27,42,0.10) !important; }
        }
      `}</style>

      {/* ── HERO ── */}
      <div style={{ background: T.navy, padding: "20px 20px 28px" }}>
        {/* Eyebrow */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            background: T.saffronBg, border: "1px solid rgba(232,137,12,0.3)",
            borderRadius: 20, padding: "5px 11px",
          }}>
            <div style={{ width: 5, height: 5, borderRadius: "50%", background: T.saffron }} />
            <span style={{ color: T.saffron, fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>
              NEARBY · VERIFIED
            </span>
          </div>
          <button
            onClick={() => setSafetyOpen(v => !v)}
            style={{
              background: safetyOpen ? T.mintBg : "rgba(255,255,255,0.07)",
              border: `1px solid ${safetyOpen ? "rgba(11,122,99,0.3)" : "rgba(255,255,255,0.1)"}`,
              borderRadius: 20, padding: "5px 11px",
              display: "flex", alignItems: "center", gap: 5, cursor: "pointer",
              color: safetyOpen ? T.mint : "rgba(255,255,255,0.55)", fontSize: 11, fontWeight: 600,
              transition: "all 0.2s",
            }}
          >
            🛡️ Safe meet-up tips
          </button>
        </div>

        {/* Safety panel */}
        {safetyOpen && (
          <div style={{
            background: T.mintBg, border: "1px solid rgba(11,122,99,0.25)",
            borderRadius: 10, padding: "10px 13px", marginBottom: 14,
            fontSize: 12, color: T.mint, lineHeight: 1.6, fontWeight: 500,
          }}>
            📍 Meet in a busy public place — a café, mall lobby, or college gate.<br />
            👀 Inspect the item carefully before handing over any money.<br />
            💬 Stick to in-app chat; never share your phone number first.
          </div>
        )}

        {/* Title */}
        <h1 style={{ margin: "0 0 4px", color: "#fff", fontSize: 28, fontWeight: 800, lineHeight: 1.15, letterSpacing: -0.5 }}>
          Find what<br />you need
        </h1>
        <p style={{ margin: "0 0 18px", color: "rgba(255,255,255,0.4)", fontSize: 13, fontWeight: 400 }}>
          {loading ? "Loading listings…" : `${filtered.length} listing${filtered.length === 1 ? "" : "s"} near you`}
        </p>

        {/* Search */}
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          background: "rgba(255,255,255,0.09)",
          border: "1.5px solid rgba(255,255,255,0.13)",
          borderRadius: T.rInput, padding: "12px 14px",
        }}>
          <span style={{ fontSize: 14, opacity: 0.5 }}>🔍</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search notes, books, gadgets…"
            style={{
              flex: 1, border: "none", outline: "none", background: "transparent",
              color: "#fff", fontSize: 14, letterSpacing: 0.1,
            }}
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              style={{
                background: "rgba(255,255,255,0.12)", border: "none",
                borderRadius: "50%", width: 20, height: 20, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "rgba(255,255,255,0.7)", fontSize: 10, padding: 0,
              }}
            >✕</button>
          )}
        </div>
      </div>

      {/* ── STICKY FILTER BAR ── */}
      <div style={{
        position: "sticky", top: 0, zIndex: 10,
        background: T.bg, borderBottom: `1px solid ${T.border}`,
        padding: "10px 16px",
      }}>
        {/* Categories */}
        <div style={{ display: "flex", gap: 7, overflowX: "auto", paddingBottom: 8 }}>
          {CATEGORIES.map(cat => {
            const active = category === cat.label;
            return (
              <button
                key={cat.label}
                onClick={() => setCategory(cat.label)}
                className="cat-pill"
                style={{
                  flexShrink: 0, padding: "8px 14px", borderRadius: T.rPill, cursor: "pointer",
                  border: `1.5px solid ${active ? cat.color : T.border}`,
                  background: active ? cat.color : T.surface,
                  display: "flex", alignItems: "center", gap: 5,
                }}
              >
                <span style={{ fontSize: 12 }}>{cat.emoji}</span>
                <span style={{
                  fontSize: 12, fontWeight: 600,
                  color: active ? "#fff" : T.textSub,
                }}>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Distance */}
        <div style={{ display: "flex", gap: 7, overflowX: "auto", alignItems: "center" }}>
          {DISTANCE_FILTERS.map(d => {
            const active = distanceFilter === d.label;
            return (
              <button
                key={d.label}
                onClick={() => handleDistanceFilterClick(d.label)}
                className="dist-pill"
                style={{
                  flexShrink: 0, padding: "7px 13px", borderRadius: T.rPill, cursor: "pointer",
                  border: `1.5px solid ${active ? T.blue : T.border}`,
                  background: active ? T.blueBg : T.surface,
                  display: "flex", alignItems: "center", gap: 4,
                }}
              >
                {d.emoji && <span style={{ fontSize: 11 }}>{d.emoji}</span>}
                <span style={{
                  fontSize: 11.5, fontWeight: 600,
                  color: active ? T.blue : T.textSub,
                }}>{d.label}</span>
              </button>
            );
          })}

          {locStatus === "loading" && (
            <span style={{ fontSize: 11, color: T.textMuted, flexShrink: 0 }}>Locating…</span>
          )}
          {locStatus === "denied" && (
            <button
              onClick={requestLocation}
              style={{
                flexShrink: 0, fontSize: 11, color: T.blue, background: "none",
                border: "none", cursor: "pointer", textDecoration: "underline", padding: 0,
              }}
            >Enable location</button>
          )}
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div style={{ padding: "14px 16px 48px", maxWidth: 720, margin: "0 auto" }}>

        {/* Section label */}
        {!loading && !error && filtered.length > 0 && (
          <div style={{
            display: "flex", alignItems: "center", gap: 8, marginBottom: 12,
          }}>
            <span style={{ fontSize: 13 }}>{activeCat.emoji}</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: T.textSub, letterSpacing: 0.3, textTransform: "uppercase" }}>
              {category === "All" ? "All listings" : category}
            </span>
            <div style={{ flex: 1, height: 1, background: T.border }} />
            <span style={{ fontSize: 11, color: T.textMuted }}>{filtered.length}</span>
          </div>
        )}

        {loading && <SkeletonGrid />}
        {!loading && error && <ErrorState message={error} />}
        {!loading && !error && filtered.length === 0 && (
          <EmptyState
            hasFilters={search.trim() !== "" || category !== "All" || distanceFilter !== "Nearest"}
            onClear={() => { setSearch(""); setCategory("All"); setDistanceFilter("Nearest"); }}
          />
        )}
        {!loading && !error && filtered.length > 0 && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(155px, 1fr))",
            gap: 12,
          }}>
            {filtered.map((item, idx) => (
              <ItemCard
                key={item.id}
                item={item}
                onClick={() => onOpenItem?.(item)}
                animDelay={Math.min(idx * 30, 200)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── PUBLIC EXPORT ─────────────────────────────────────────────────────────────
export default function BrowseItemsScreen({ onOpenItem }) {
  return (
    <Suspense fallback={<div style={{ padding: "12px 16px" }}><SkeletonGrid /></div>}>
      <BrowseItemsInner onOpenItem={onOpenItem} />
    </Suspense>
  );
}

// ── ITEM CARD ─────────────────────────────────────────────────────────────────
function ItemCard({ item, onClick, animDelay = 0 }) {
  const condColor = CONDITION_COLORS[item.condition] || T.textMuted;
  const catEmoji  = CATEGORIES.find(c => c.label === item.category)?.emoji || "📦";

  return (
    <div
      onClick={onClick}
      className="item-card"
      style={{
        background: T.surface,
        borderRadius: T.rCard,
        overflow: "hidden",
        border: `1px solid ${T.border}`,
        cursor: "pointer",
        boxShadow: "0 2px 8px rgba(13,27,42,0.05)",
        animationDelay: `${animDelay}ms`,
        // Signature: left accent stripe keyed to condition
        borderLeft: `3px solid ${condColor}`,
      }}
    >
      {/* Image */}
      <div style={{ position: "relative", paddingTop: "75%", background: "#EDEAE3" }}>
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            style={{
              position: "absolute", inset: 0,
              width: "100%", height: "100%", objectFit: "cover",
            }}
          />
        ) : (
          <div style={{
            position: "absolute", inset: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 34, opacity: 0.25,
          }}>
            {catEmoji}
          </div>
        )}

        {/* Condition badge — top left */}
        {item.condition && (
          <div style={{
            position: "absolute", top: 7, left: 7,
            background: condColor, color: "#fff",
            fontSize: 9, fontWeight: 700, letterSpacing: 0.5,
            padding: "3px 7px", borderRadius: 6,
          }}>{item.condition.toUpperCase()}</div>
        )}

        {/* Distance badge — top right */}
        {item._distanceKm != null && (
          <div style={{
            position: "absolute", top: 7, right: 7,
            background: "rgba(13,27,42,0.72)", backdropFilter: "blur(4px)",
            color: T.saffron,
            fontSize: 9, fontWeight: 700, letterSpacing: 0.3,
            padding: "3px 7px", borderRadius: 6,
            display: "flex", alignItems: "center", gap: 3,
          }}>
            📍 {formatDistance(item._distanceKm)}
          </div>
        )}
      </div>

      {/* Body */}
      <div style={{ padding: "10px 11px 11px" }}>
        <div style={{
          fontSize: 13, fontWeight: 600, color: T.textPrimary, lineHeight: 1.3,
          overflow: "hidden", display: "-webkit-box",
          WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
        }}>
          {item.title || "Untitled"}
        </div>

        <div style={{ marginTop: 5, fontSize: 16, fontWeight: 800, color: T.textPrimary, letterSpacing: -0.3 }}>
          ₹{Number(item.price || 0).toLocaleString("en-IN")}
        </div>

        <div style={{ marginTop: 7, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
          <span style={{
            fontSize: 11, color: T.textMuted, fontWeight: 500,
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "65%",
          }}>
            {item.sellerArea || item.address || "Nearby"}
          </span>
          <span style={{
            fontSize: 10, color: T.textMuted, fontWeight: 400, whiteSpace: "nowrap",
          }}>
            {timeAgo(item.createdAt)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── EMPTY STATE ───────────────────────────────────────────────────────────────
function EmptyState({ hasFilters, onClear }) {
  return (
    <div style={{
      textAlign: "center", padding: "60px 20px",
      display: "flex", flexDirection: "column", alignItems: "center", gap: 12,
    }}>
      <div style={{
        width: 60, height: 60, borderRadius: 18, background: T.saffronBg,
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28,
      }}>
        {hasFilters ? "🔍" : "📦"}
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, color: T.textPrimary }}>
        {hasFilters ? "No matches" : "Nothing listed yet"}
      </div>
      <div style={{ fontSize: 13, color: T.textSub, maxWidth: 240, lineHeight: 1.6 }}>
        {hasFilters
          ? "Try adjusting your search, category, or distance."
          : "Be the first to list something in your area."}
      </div>
      {hasFilters && (
        <button
          onClick={onClear}
          style={{
            marginTop: 4, padding: "10px 20px", borderRadius: T.rPill,
            border: "none", background: T.navy, color: T.saffron,
            fontSize: 13, fontWeight: 700, cursor: "pointer",
          }}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

// ── ERROR STATE ───────────────────────────────────────────────────────────────
function ErrorState({ message }) {
  return (
    <div style={{
      textAlign: "center", padding: "52px 20px",
      display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
    }}>
      <div style={{ fontSize: 28 }}>⚠️</div>
      <div style={{ fontSize: 13, color: T.textSub, maxWidth: 260, lineHeight: 1.5 }}>{message}</div>
    </div>
  );
}

// ── SKELETON GRID ─────────────────────────────────────────────────────────────
function SkeletonGrid() {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(155px, 1fr))",
      gap: 12,
    }}>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} style={{
          borderRadius: T.rCard, overflow: "hidden", background: T.surface,
          border: `1px solid ${T.border}`, borderLeft: `3px solid #E5E7EB`,
        }}>
          <div style={{ paddingTop: "75%", background: "#EDEAE3", animation: "pulse 1.4s ease-in-out infinite" }} />
          <div style={{ padding: "10px 11px 12px" }}>
            <div style={{ height: 11, width: "75%", background: "#EDEAE3", borderRadius: 4, animation: "pulse 1.4s ease-in-out infinite" }} />
            <div style={{ height: 13, width: "45%", marginTop: 7, background: "#EDEAE3", borderRadius: 4, animation: "pulse 1.4s ease-in-out infinite" }} />
            <div style={{ height: 9,  width: "55%", marginTop: 8, background: "#EDEAE3", borderRadius: 4, animation: "pulse 1.4s ease-in-out infinite" }} />
          </div>
        </div>
      ))}
    </div>
  );
}