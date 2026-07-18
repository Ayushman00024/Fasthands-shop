"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";

const C = {
  amber:   "#F5A623",
  dark:    "#0A0A0A",
  bg:      "#F4F1EC",
  green:   "#0F6E56",
  greenBg: "#E6F5EE",
  blue:    "#185FA5",
};

const CONDITION_COLORS = {
  New:  "#0F6E56",
  Good: "#185FA5",
  Fair: "#F5A623",
  Worn: "#AAAAAA",
};

const CATEGORIES = [
  { label: "All",     emoji: "✦" },
  { label: "Notes",   emoji: "📄" },
  { label: "Books",   emoji: "📚" },
  { label: "Gadgets", emoji: "📱" },
  { label: "Hostel",  emoji: "🏠" },
  { label: "Other",   emoji: "📦" },
];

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
  return ts.toDate().toLocaleDateString();
}

export default function ItemDetailPage() {
  const router = useRouter();
  const { id } = useParams();

  const [item,    setItem]    = useState(null);
  const [seller,  setSeller]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [user,    setUser]    = useState(null);

  // Auth
  useEffect(() => {
    const auth = getAuth();
    return onAuthStateChanged(auth, u => setUser(u));
  }, []);

  // Fetch item
  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const snap = await getDoc(doc(db, "items", id));
        if (!snap.exists()) { setError("Item not found."); setLoading(false); return; }
        const data = { id: snap.id, ...snap.data() };
        setItem(data);

        // Fetch seller profile if sellerId exists
        if (data.sellerId) {
          try {
            const sellerSnap = await getDoc(doc(db, "users", data.sellerId));
            if (sellerSnap.exists()) setSeller(sellerSnap.data());
          } catch (_) {}
        }
        setLoading(false);
      } catch (e) {
        console.error(e);
        setError("Couldn't load this item.");
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <LoadingScreen />;
  if (error)   return <ErrorScreen message={error} onBack={() => router.back()} />;
  if (!item)   return null;

  const isSold     = item.isSold === true;
  const isReserved = item.isReserved === true && !isSold;
  const condColor  = CONDITION_COLORS[item.condition] || "#AAAAAA";
  const catEmoji   = CATEGORIES.find(c => c.label === item.category)?.emoji || "📦";

  const whatsappMsg = encodeURIComponent(
    `Hi! I saw your listing on Fasthands — "${item.title}" for ₹${Number(item.price || 0).toLocaleString("en-IN")}. Is it still available?`
  );
  const whatsappUrl = item.sellerPhone
    ? `https://wa.me/91${item.sellerPhone.replace(/\D/g, "")}?text=${whatsappMsg}`
    : null;

  const isOwner = user && item.sellerId && user.uid === item.sellerId;

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "DM Sans, sans-serif", paddingBottom: 100 }}>

      {/* Top bar */}
      <div style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "rgba(244,241,236,0.92)", backdropFilter: "blur(10px)",
        borderBottom: "1px solid rgba(0,0,0,0.06)",
        padding: "12px 16px",
        display: "flex", alignItems: "center", gap: 12,
      }}>
        <button
          onClick={() => router.back()}
          style={{
            width: 36, height: 36, borderRadius: 10, border: "1.5px solid rgba(0,0,0,0.08)",
            background: "#fff", cursor: "pointer", display: "flex",
            alignItems: "center", justifyContent: "center", fontSize: 16,
          }}
        >←</button>
        <span style={{ fontSize: 14, fontWeight: 700, color: C.dark, flex: 1,
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {item.title || "Item"}
        </span>
      </div>

      {/* Image */}
      <div style={{ position: "relative", width: "100%", aspectRatio: "1 / 1", background: "#EFEAE2", maxHeight: 400, overflow: "hidden" }}>
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            style={{
              width: "100%", height: "100%", objectFit: "cover",
              filter: isSold ? "grayscale(0.5)" : "none",
              opacity: isSold ? 0.7 : 1,
            }}
          />
        ) : (
          <div style={{
            width: "100%", height: "100%", minHeight: 280,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 72, opacity: 0.2,
          }}>{catEmoji}</div>
        )}

        {/* Condition badge */}
        {item.condition && !isSold && (
          <div style={{
            position: "absolute", top: 14, left: 14,
            background: "rgba(255,255,255,0.93)", color: condColor,
            fontSize: 11, fontWeight: 700, letterSpacing: 0.3,
            padding: "4px 10px", borderRadius: 8,
          }}>{item.condition}</div>
        )}

        {/* Reserved badge */}
        {isReserved && (
          <div style={{
            position: "absolute", top: 14, right: 14,
            background: C.amber, color: "#fff",
            fontSize: 10, fontWeight: 800, letterSpacing: 0.8,
            padding: "4px 10px", borderRadius: 8,
          }}>RESERVED</div>
        )}

        {/* Sold overlay */}
        {isSold && (
          <div style={{
            position: "absolute", inset: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            background: "rgba(0,0,0,0.25)",
          }}>
            <span style={{
              fontSize: 18, fontWeight: 800, color: "#fff", letterSpacing: 3,
              background: "rgba(0,0,0,0.6)", padding: "8px 20px", borderRadius: 10,
            }}>SOLD</span>
          </div>
        )}
      </div>

      {/* Main content */}
      <div style={{ padding: "20px 16px 0", maxWidth: 720, margin: "0 auto" }}>

        {/* Price + title */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: C.dark, lineHeight: 1.25, flex: 1 }}>
            {item.title || "Untitled"}
          </h1>
          <div style={{ fontSize: 22, fontWeight: 800, color: isSold ? "#BBB" : C.dark, flexShrink: 0 }}>
            ₹{Number(item.price || 0).toLocaleString("en-IN")}
          </div>
        </div>

        {/* Meta row */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          {item.category && (
            <span style={{
              fontSize: 11, fontWeight: 600, color: "#666",
              background: "#fff", border: "1px solid rgba(0,0,0,0.08)",
              borderRadius: 7, padding: "4px 10px",
            }}>{catEmoji} {item.category}</span>
          )}
          {item.condition && (
            <span style={{
              fontSize: 11, fontWeight: 700, color: condColor,
              background: "rgba(0,0,0,0.04)", borderRadius: 7, padding: "4px 10px",
            }}>{item.condition}</span>
          )}
          <span style={{
            fontSize: 11, color: "#999", padding: "4px 0",
          }}>Listed {timeAgo(item.createdAt)}</span>
        </div>

        {/* Description */}
        {item.description && (
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#AAA", letterSpacing: 1, marginBottom: 8, textTransform: "uppercase" }}>
              Description
            </div>
            <p style={{ margin: 0, fontSize: 14, color: "#444", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
              {item.description}
            </p>
          </div>
        )}

        {/* Location */}
        {(item.sellerArea || item.address) && (
          <div style={{
            marginTop: 20, display: "flex", alignItems: "center", gap: 10,
            background: "#fff", borderRadius: 12, padding: "12px 14px",
            border: "1px solid rgba(0,0,0,0.06)",
          }}>
            <span style={{ fontSize: 18 }}>📍</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: C.dark }}>
                {item.sellerArea || item.address}
              </div>
              {item.sellerCollege && (
                <div style={{ fontSize: 11, color: "#999", marginTop: 2 }}>{item.sellerCollege}</div>
              )}
            </div>
          </div>
        )}

        {/* Seller card */}
        <div style={{
          marginTop: 16, display: "flex", alignItems: "center", gap: 12,
          background: "#fff", borderRadius: 12, padding: "12px 14px",
          border: "1px solid rgba(0,0,0,0.06)",
        }}>
          <div style={{
            width: 42, height: 42, borderRadius: "50%", flexShrink: 0,
            background: C.dark, display: "flex", alignItems: "center", justifyContent: "center",
            overflow: "hidden",
          }}>
            {seller?.photoURL
              ? <img src={seller.photoURL} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : <span style={{ fontSize: 18 }}>👤</span>
            }
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.dark }}>
              {seller?.displayName || item.sellerName || "Seller"}
            </div>
            <div style={{ fontSize: 11, color: "#999", marginTop: 2 }}>
              {seller?.college || item.sellerCollege || "Campus seller"}
            </div>
          </div>
          <div style={{
            fontSize: 10, fontWeight: 600, color: C.green,
            background: C.greenBg, borderRadius: 6, padding: "3px 8px",
          }}>✓ Verified</div>
        </div>

        {/* Safety note */}
        <div style={{
          marginTop: 16, display: "flex", alignItems: "center", gap: 10,
          background: C.greenBg, border: "1px solid rgba(15,110,86,0.18)",
          borderRadius: 12, padding: "12px 14px",
        }}>
          <span style={{ fontSize: 16 }}>🛡️</span>
          <span style={{ fontSize: 12, color: C.green, fontWeight: 600, lineHeight: 1.5 }}>
            Meet in a safe public spot. Inspect before you pay. Never send money in advance.
          </span>
        </div>
      </div>

      {/* Bottom CTA */}
      {!isOwner && (
        <div style={{
          position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 50,
          background: "rgba(244,241,236,0.96)", backdropFilter: "blur(12px)",
          borderTop: "1px solid rgba(0,0,0,0.07)",
          padding: "12px 16px 24px",
          display: "flex", gap: 10, maxWidth: 720, margin: "0 auto",
        }}>
          {isSold ? (
            <div style={{
              flex: 1, textAlign: "center", padding: "14px",
              background: "#F0F0F0", borderRadius: 14,
              fontSize: 14, fontWeight: 700, color: "#999",
            }}>This item has been sold</div>
          ) : whatsappUrl ? (
            
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                background: "#25D366", borderRadius: 14, padding: "15px",
                fontSize: 15, fontWeight: 700, color: "#fff",
                textDecoration: "none",
              }}
            >
              <span style={{ fontSize: 20 }}>💬</span> Chat on WhatsApp
            </a>
          ) : (
            <div style={{
              flex: 1, textAlign: "center", padding: "14px",
              background: "#F0F0F0", borderRadius: 14,
              fontSize: 13, fontWeight: 600, color: "#999",
            }}>Contact info not available</div>
          )}
        </div>
      )}

      {/* Owner actions */}
      {isOwner && (
        <div style={{
          position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 50,
          background: "rgba(244,241,236,0.96)", backdropFilter: "blur(12px)",
          borderTop: "1px solid rgba(0,0,0,0.07)",
          padding: "12px 16px 24px",
          display: "flex", gap: 10,
        }}>
          <button
            onClick={() => router.push(`/sell?edit=${id}`)}
            style={{
              flex: 1, padding: "14px", borderRadius: 14, border: "1.5px solid rgba(0,0,0,0.1)",
              background: "#fff", fontSize: 14, fontWeight: 700, color: C.dark, cursor: "pointer",
            }}
          >✏️ Edit listing</button>
        </div>
      )}

      <style>{`* { box-sizing: border-box; } button { font-family: inherit; }`}</style>
    </div>
  );
}

// ── LOADING ───────────────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div style={{ minHeight: "100vh", background: "#F4F1EC", fontFamily: "DM Sans, sans-serif" }}>
      <div style={{ height: 60, background: "#fff", borderBottom: "1px solid rgba(0,0,0,0.06)" }} />
      <div style={{ aspectRatio: "1/1", maxHeight: 400, background: "#EFEAE2", animation: "pulse 1.3s ease-in-out infinite" }} />
      <div style={{ padding: "20px 16px" }}>
        {[80, 50, 100, 70].map((w, i) => (
          <div key={i} style={{
            height: i === 0 ? 24 : 14, width: `${w}%`, background: "#EFEAE2",
            borderRadius: 6, marginBottom: 14, animation: "pulse 1.3s ease-in-out infinite",
          }} />
        ))}
      </div>
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.55} }`}</style>
    </div>
  );
}

// ── ERROR ─────────────────────────────────────────────────────────────────────
function ErrorScreen({ message, onBack }) {
  return (
    <div style={{
      minHeight: "100vh", background: "#F4F1EC", fontFamily: "DM Sans, sans-serif",
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12,
    }}>
      <div style={{ fontSize: 36 }}>⚠️</div>
      <div style={{ fontSize: 14, color: "#888" }}>{message}</div>
      <button
        onClick={onBack}
        style={{
          marginTop: 8, padding: "10px 20px", borderRadius: 10, border: "none",
          background: "#0A0A0A", color: "#F5A623", fontSize: 13, fontWeight: 700, cursor: "pointer",
        }}
      >← Go back</button>
    </div>
  );
}