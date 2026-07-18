"use client";

import { useState, useRef } from "react";
import { db, storage }   from "@/lib/firebase";
import { getAuth }       from "firebase/auth";
import { collection, addDoc, doc, getDoc, Timestamp, GeoPoint } from "firebase/firestore";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";

const auth = getAuth();

// ── COLORS ────────────────────────────────────────────────────────────────────
const C = {
  amber:   "#F5A623",
  dark:    "#0A0A0A",
  bg:      "#F4F1EC",
  blue:    "#185FA5",
  blueBg:  "#E6F0FB",
  green:   "#0F6E56",
  greenBg: "#E6F5EE",
};

const CATEGORIES = [
  { label: "Notes",   emoji: "📄" },
  { label: "Books",   emoji: "📚" },
  { label: "Gadgets", emoji: "📱" },
  { label: "Hostel",  emoji: "🏠" },
  { label: "Other",   emoji: "📦" },
];

const CONDITIONS = ["New", "Good", "Fair", "Worn"];
const CONDITION_COLORS = {
  New:  "#0F6E56",
  Good: "#185FA5",
  Fair: "#F5A623",
  Worn: "#AAAAAA",
};

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function SellItemScreen() {
  const [title,      setTitle]      = useState("");
  const [price,      setPrice]      = useState("");
  const [desc,       setDesc]       = useState("");
  const [phone,      setPhone]      = useState("");
  const [address,    setAddress]    = useState("");
  const [category,   setCategory]   = useState("Notes");
  const [condition,  setCondition]  = useState("Good");

  const [preview,    setPreview]    = useState(null);
  const [imageFile,  setImageFile]  = useState(null);
  const [isPosting,  setIsPosting]  = useState(false);
  const [uploadPct,  setUploadPct]  = useState(null);
  const [toast,      setToast]      = useState(null);

  // ── location state ──
  const [location,   setLocation]   = useState(null);
  const [locLoading, setLocLoading] = useState(false);

  const fileInputRef = useRef(null);

  // ── helpers ────────────────────────────────────────────────────────────────
  function showToast(msg, ok = false) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 2500);
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = ev => setPreview(ev.target.result);
    reader.readAsDataURL(file);
  }

  async function uploadImage(uid) {
    if (!imageFile) return null;
    const storageRef = ref(storage, `item_images/${uid}/${Date.now()}.jpg`);
    return new Promise((resolve, reject) => {
      const task = uploadBytesResumable(storageRef, imageFile);
      task.on(
        "state_changed",
        snap => setUploadPct(snap.bytesTransferred / snap.totalBytes),
        reject,
        async () => resolve(await getDownloadURL(task.snapshot.ref)),
      );
    });
  }

  // ── location detection ─────────────────────────────────────────────────────
  function detectLocation() {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported by this browser");
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocLoading(false);
      },
      () => {
        showToast("Could not get location. Please allow access and retry.");
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function clearLocation() {
    setLocation(null);
  }

  // ── map URL ────────────────────────────────────────────────────────────────
  function mapSrc(lat, lng) {
    const d = 0.005;
    return (
      `https://www.openstreetmap.org/export/embed.html` +
      `?bbox=${lng - d},${lat - d},${lng + d},${lat + d}` +
      `&layer=mapnik&marker=${lat},${lng}`
    );
  }

  // ── post ───────────────────────────────────────────────────────────────────
  async function postItem() {
    if (!title.trim())   return showToast("Please add a title");
    const p = parseFloat(price);
    if (!p || p <= 0)    return showToast("Please enter a valid price");
    if (!desc.trim())    return showToast("Please add a description");
    if (!address.trim()) return showToast("Please add a pickup address");

    setIsPosting(true);
    setUploadPct(null);

    const user = auth.currentUser;
    if (!user) {
      showToast("Please sign in first");
      setIsPosting(false);
      return;
    }

    try {
      const [imageUrl, sellerSnap] = await Promise.all([
        uploadImage(user.uid),
        getDoc(doc(db, "users", user.uid)),
      ]);

      const seller = sellerSnap.data() || {};

      await addDoc(collection(db, "items"), {
        title:           title.trim(),
        price:           p,
        description:     desc.trim(),
        category,
        condition,
        phoneNumber:     phone.trim(),
        address:         address.trim(),
        location:        location ? new GeoPoint(location.lat, location.lng) : null,
        imageUrl:        imageUrl || "",
        userId:          user.uid,
        sellerName:      seller.name          || "",
        sellerCollege:   seller.college       || "",
        sellerCity:      seller.city          || "",
        sellerEmail:     seller.email         || user.email || "",
        sellerPhoto:     seller.profilePicUrl || "",
        status:          "available",
        isSold:          false,
        isReserved:      false,
        createdAt:       Timestamp.now(),
        views:           0,
        interestedCount: 0,
      });

      showToast("✅ Listing posted successfully!", true);

      setTitle("");
      setPrice("");
      setDesc("");
      setPhone("");
      setAddress("");
      setPreview(null);
      setImageFile(null);
      setLocation(null);
    } catch (err) {
      showToast("Failed to post listing. Please try again.");
      console.error(err);
    } finally {
      setIsPosting(false);
      setUploadPct(null);
    }
  }

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "DM Sans, sans-serif" }}>

      {/* Hero */}
      <div style={{ background: C.dark, position: "relative", overflow: "hidden" }}>
        <div style={{ padding: "20px 20px 48px" }}>
          <h1 style={{ margin: 0, color: "#fff", fontSize: 26, fontWeight: 700, lineHeight: 1.2 }}>
            List your item
          </h1>
          <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
            Help your campus. Earn instantly.
          </p>
        </div>
        <svg viewBox="0 0 400 28" style={{ display: "block", marginTop: -1 }}>
          <path d="M0,28 L0,18 C40,4 100,24 200,14 C300,4 360,22 400,10 L400,28 Z" fill={C.bg} />
        </svg>
      </div>

      {/* Form */}
      <div style={{ padding: "0 16px 40px", maxWidth: 640, margin: "0 auto" }}>

        {/* Photo */}
        <SectionLabel text="Item photo" />
        <input ref={fileInputRef} type="file" accept="image/*"
          style={{ display: "none" }} onChange={handleFileChange} />
        <div
          onClick={() => !isPosting && fileInputRef.current?.click()}
          style={{
            height: 180, borderRadius: 16, overflow: "hidden", cursor: "pointer",
            border: preview
              ? "1.5px solid rgba(15,110,86,0.35)"
              : "1.5px solid rgba(0,0,0,0.08)",
            background: "#fff", position: "relative",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          {preview ? (
            <>
              <img src={preview} alt="preview"
                style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <button
                onClick={e => { e.stopPropagation(); setPreview(null); setImageFile(null); }}
                style={{
                  position: "absolute", top: 8, right: 8,
                  background: "rgba(0,0,0,0.55)", border: "none",
                  borderRadius: 8, width: 32, height: 32, cursor: "pointer",
                  color: "#fff", fontSize: 16,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}
              >✕</button>
            </>
          ) : (
            <div style={{ textAlign: "center" }}>
              <div style={{
                width: 48, height: 48, borderRadius: 14,
                background: "#FFF0D6", margin: "0 auto",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24,
              }}>🖼️</div>
              <div style={{ marginTop: 10, fontSize: 14, fontWeight: 600, color: "#1A1A1A" }}>
                Add a photo
              </div>
              <div style={{ fontSize: 12, color: "#AAAAAA", marginTop: 3 }}>
                Listings with photos sell faster
              </div>
            </div>
          )}
        </div>

        {/* Details */}
        <SectionLabel text="Item details" />
        <Card>
          <FieldRow icon="📝" iconBg="#FFF0D6" label="Title"
            value={title} onChange={setTitle} placeholder="e.g. Physics Notes Sem 3" divider />
          <FieldRow icon="ℹ️" iconBg={C.blueBg} label="Description"
            value={desc} onChange={setDesc}
            placeholder="What condition is it in? Any details?"
            multiline divider />
          <FieldRow icon="₹" iconBg={C.greenBg} label="Price (₹)"
            value={price} onChange={setPrice}
            placeholder="Set your price" type="number" />
        </Card>

        {/* Category */}
        <SectionLabel text="Category" />
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
          {CATEGORIES.map(cat => (
            <button key={cat.label} onClick={() => setCategory(cat.label)}
              style={{
                flexShrink: 0, padding: "10px 16px", borderRadius: 10, cursor: "pointer",
                border: `1.5px solid ${category === cat.label ? C.dark : "rgba(0,0,0,0.07)"}`,
                background: category === cat.label ? C.dark : "#fff",
                display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
                transition: "all 0.18s",
              }}
            >
              <span style={{ fontSize: 16 }}>{cat.emoji}</span>
              <span style={{
                fontSize: 11, fontWeight: 500,
                color: category === cat.label ? C.amber : "#666",
              }}>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Condition */}
        <SectionLabel text="Condition" />
        <div style={{ display: "flex", gap: 8 }}>
          {CONDITIONS.map(c => (
            <button key={c} onClick={() => setCondition(c)}
              style={{
                flex: 1, padding: "10px 0", borderRadius: 10, cursor: "pointer",
                border: `1.5px solid ${condition === c ? CONDITION_COLORS[c] : "rgba(0,0,0,0.07)"}`,
                background: condition === c ? CONDITION_COLORS[c] + "1A" : "#fff",
                fontSize: 12, fontWeight: 600,
                color: condition === c ? CONDITION_COLORS[c] : "#888",
                transition: "all 0.18s",
              }}
            >{c}</button>
          ))}
        </div>

        {/* Pickup Address */}
        <SectionLabel text="Pickup address" />
        <Card>
          <FieldRow icon="🏠" iconBg={C.blueBg} label="Pickup Address"
            value={address} onChange={setAddress}
            placeholder="e.g. Block C Room 204, Boys Hostel" multiline />
        </Card>

        {/* Pickup Location (GPS) */}
        <SectionLabel text="Pickup location" />
        <Card>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }}>
            <div style={{
              width: 32, height: 32, borderRadius: 9, background: C.blueBg, flexShrink: 0,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15,
            }}>📍</div>

            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 10, color: "#AAAAAA", fontWeight: 500, letterSpacing: 0.4, marginBottom: 2 }}>
                GPS LOCATION
              </div>
              <div style={{ fontSize: 13, fontWeight: 500, color: location ? C.green : "#AAAAAA" }}>
                {location
                  ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`
                  : "Optional — helps buyers find you"}
              </div>
            </div>

            {location ? (
              <button
                onClick={clearLocation}
                style={{
                  padding: "7px 12px", borderRadius: 8,
                  border: "1px solid rgba(0,0,0,0.1)",
                  background: "#fff", fontSize: 12, cursor: "pointer", color: "#888",
                  fontFamily: "inherit",
                }}
              >Clear</button>
            ) : (
              <button
                onClick={locLoading ? undefined : detectLocation}
                disabled={locLoading}
                style={{
                  padding: "7px 14px", borderRadius: 8,
                  border: `1.5px solid ${C.blue}`,
                  background: C.blueBg, fontSize: 12, fontWeight: 600,
                  cursor: locLoading ? "not-allowed" : "pointer",
                  color: C.blue, fontFamily: "inherit",
                  display: "flex", alignItems: "center", gap: 5,
                }}
              >
                {locLoading ? (
                  <><Spinner size={14} color={C.blue} /> Detecting…</>
                ) : (
                  <>📡 Detect</>
                )}
              </button>
            )}
          </div>

          {location && (
            <iframe
              title="Pickup location map"
              src={mapSrc(location.lat, location.lng)}
              style={{
                width: "100%", height: 180, border: "none",
                borderTop: "1px solid rgba(0,0,0,0.06)",
                borderRadius: "0 0 16px 16px", display: "block",
              }}
            />
          )}
        </Card>

        {/* Contact */}
        <SectionLabel text="Contact number" />
        <Card>
          <FieldRow icon="📞" iconBg={C.greenBg} label="Phone Number"
            value={phone} onChange={setPhone}
            placeholder="e.g. 9876543210" type="tel" />
        </Card>

        <div style={{ height: 20 }} />

        {/* Submit */}
        <button
          onClick={isPosting ? undefined : postItem}
          disabled={isPosting}
          style={{
            width: "100%", padding: "16px", borderRadius: 14, border: "none",
            background: C.amber, cursor: isPosting ? "not-allowed" : "pointer",
            position: "relative", overflow: "hidden",
          }}
        >
          {uploadPct !== null && (
            <div style={{
              position: "absolute", inset: 0,
              background: "rgba(255,255,255,0.25)",
              width: `${uploadPct * 100}%`, transition: "width 0.2s",
            }} />
          )}
          <span style={{
            position: "relative", fontSize: 15, fontWeight: 700, color: C.dark,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          }}>
            {isPosting ? (
              <><Spinner />{uploadPct !== null ? `Uploading ${Math.round(uploadPct * 100)}%` : "Posting…"}</>
            ) : (
              <>↑ Post listing</>
            )}
          </span>
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", bottom: 24, left: 16, right: 16,
          background: C.dark, color: "#fff",
          padding: "12px 16px", borderRadius: 10,
          fontSize: 13, fontWeight: 500, zIndex: 999,
          animation: "fadeIn 0.2s ease",
        }}>
          {toast.msg}
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }
        @keyframes spin    { to { transform: rotate(360deg) } }
        * { box-sizing: border-box; }
        button { font-family: inherit; }
        input, textarea { font-family: inherit; }
      `}</style>
    </div>
  );
}

// ── SUB-COMPONENTS ────────────────────────────────────────────────────────────
function SectionLabel({ text }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 600, color: "#AAAAAA",
      letterSpacing: 1.0, textTransform: "uppercase",
      marginTop: 16, marginBottom: 10, paddingLeft: 2,
    }}>{text}</div>
  );
}

function Card({ children }) {
  return (
    <div style={{
      background: "#fff", borderRadius: 16,
      border: "1px solid rgba(0,0,0,0.06)",
    }}>{children}</div>
  );
}

function FieldRow({ icon, iconBg, label, value, onChange, placeholder, type = "text", multiline, divider }) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 14px" }}>
        <div style={{
          width: 32, height: 32, borderRadius: 9, background: iconBg, flexShrink: 0,
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15,
        }}>{icon}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, color: "#AAAAAA", fontWeight: 500, letterSpacing: 0.4, marginBottom: 2 }}>
            {label.toUpperCase()}
          </div>
          {multiline ? (
            <textarea
              rows={3}
              value={value}
              onChange={e => onChange(e.target.value)}
              placeholder={placeholder}
              style={{
                width: "100%", border: "none", outline: "none", resize: "none",
                fontSize: 14, fontWeight: 500, color: "#1A1A1A", background: "transparent",
                padding: 0,
              }}
            />
          ) : (
            <input
              type={type}
              value={value}
              onChange={e => onChange(e.target.value)}
              placeholder={placeholder}
              style={{
                width: "100%", border: "none", outline: "none",
                fontSize: 14, fontWeight: 500, color: "#1A1A1A", background: "transparent",
                padding: 0,
              }}
            />
          )}
        </div>
      </div>
      {divider && <div style={{ height: 1, background: "rgba(0,0,0,0.05)" }} />}
    </div>
  );
}

function Spinner({ size = 18, color = C.dark }) {
  return (
    <div style={{
      width: size, height: size,
      border: `2.5px solid rgba(0,0,0,0.15)`,
      borderTopColor: color,
      borderRadius: "50%",
      animation: "spin 0.7s linear infinite",
      flexShrink: 0,
    }} />
  );
}