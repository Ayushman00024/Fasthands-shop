"use client";
export const dynamic = "force-dynamic";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";

const auth = getAuth();

const C = { amber: "#F5A623", dark: "#0D1B2A", bg: "#F9F7F2" };

const PERSONAL_FIELDS = [
  { key: "name",  label: "Full Name",    icon: "👤", type: "text",
    validate: v => !v.trim() ? "Please enter your name" : null },
  { key: "phone", label: "Phone Number", icon: "📞", type: "tel",
    validate: v => v.trim().length < 10 ? "Enter valid phone number" : null },
];

const ADDRESS_FIELDS = [
  { key: "street",  label: "Street / Locality", icon: "🏘️", type: "text",
    validate: v => !v.trim() ? "Please enter your street/locality" : null },
  { key: "city",    label: "City",              icon: "🏙️", type: "text",
    validate: v => !v.trim() ? "Please enter your city" : null },
  { key: "state",   label: "State",             icon: "🗺️", type: "text",
    validate: v => !v.trim() ? "Please enter your state" : null },
  { key: "pincode", label: "Pincode",            icon: "📍", type: "number",
    validate: v => v.trim().length !== 6 ? "Enter valid 6-digit pincode" : null },
];

export default function EditProfileScreen() {
  const router = useRouter();
  const [authUser,   setAuthUser]   = useState(undefined);
  const [isSaving,   setIsSaving]   = useState(false);
  const [isExisting, setIsExisting] = useState(false);
  const [errors,     setErrors]     = useState({});
  const [touched,    setTouched]    = useState({});
  const [form, setForm] = useState({
    name: "", phone: "", street: "", city: "", state: "", pincode: "",
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async user => {
      if (!user) { router.push("/profile"); return; }
      setAuthUser(user);
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        const d = snap.data();
        setIsExisting(true);
        setForm({
          name:    d.name    ?? "",
          phone:   d.phone   ?? "",
          street:  d.street  ?? "",
          city:    d.city    ?? "",
          state:   d.state   ?? "",
          pincode: d.pincode ?? "",
        });
      }
    });
    return unsub;
  }, []);

  function handleChange(key, value) {
    setForm(prev => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: null }));
  }

  function handleBlur(key) {
    setTouched(prev => ({ ...prev, [key]: true }));
  }

  function validate() {
    const allFields = [...PERSONAL_FIELDS, ...ADDRESS_FIELDS];
    const newErrors = {};
    allFields.forEach(f => {
      const err = f.validate(form[f.key] ?? "");
      if (err) newErrors[f.key] = err;
    });
    setErrors(newErrors);
    setTouched(Object.fromEntries(allFields.map(f => [f.key, true])));
    return Object.keys(newErrors).length === 0;
  }

  async function saveProfile() {
    if (!validate() || !authUser) return;
    setIsSaving(true);
    try {
      await setDoc(doc(db, "users", authUser.uid), {
        name:              form.name.trim(),
        email:             authUser.email ?? "",
        phone:             form.phone.trim(),
        street:            form.street.trim(),
        city:              form.city.trim(),
        state:             form.state.trim(),
        pincode:           form.pincode.trim(),
        isProfileComplete: true,
      }, { merge: true });
      router.push("/profile");
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  }

  if (authUser === undefined) return <LoadingScreen />;

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "inherit" }}>

      {/* AppBar */}
      <div style={{
        background: C.dark, padding: "16px 20px",
        display: "flex", alignItems: "center", gap: 12,
        position: "sticky", top: 0, zIndex: 10,
      }}>
        {isExisting && (
          <button onClick={() => router.back()} style={{
            background: "none", border: "none", cursor: "pointer",
            color: "#fff", fontSize: 20, padding: 0, lineHeight: 1,
          }}>←</button>
        )}
        <span style={{ color: "#fff", fontSize: 16, fontWeight: 600 }}>
          Complete Your Profile
        </span>
      </div>

      {/* Body */}
      <div style={{ padding: 24, maxWidth: 560, margin: "0 auto" }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#1C1C1C" }}>
          Tell us about yourself
        </h1>
        <p style={{ margin: "8px 0 32px", color: "rgba(0,0,0,0.45)", fontSize: 13 }}>
          This helps buyers and sellers trust you on Fasthands
        </p>

        {/* Personal fields */}
        {PERSONAL_FIELDS.map(f => (
          <FieldInput
            key={f.key} field={f} value={form[f.key]}
            error={touched[f.key] ? errors[f.key] : null}
            onChange={v => handleChange(f.key, v)}
            onBlur={() => handleBlur(f.key)}
          />
        ))}

        {/* Address section header */}
        <SectionHeader title="Address Details" icon="🏠" />
        <div style={{ height: 12 }} />

        {/* Address fields */}
        {ADDRESS_FIELDS.map(f => (
          <FieldInput
            key={f.key} field={f} value={form[f.key]}
            error={touched[f.key] ? errors[f.key] : null}
            onChange={v => handleChange(f.key, v)}
            onBlur={() => handleBlur(f.key)}
          />
        ))}

        <div style={{ height: 32 }} />

        {/* Save button */}
        <button
          onClick={isSaving ? undefined : saveProfile}
          disabled={isSaving}
          style={{
            width: "100%", height: 52, borderRadius: 8, border: "none",
            background: C.amber, cursor: isSaving ? "not-allowed" : "pointer",
            fontSize: 16, fontWeight: 700, color: "#fff",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          {isSaving ? <Spinner /> : "Save & Continue"}
        </button>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        * { box-sizing: border-box; }
        input { font-family: inherit; }
        button { font-family: inherit; }
        input:focus { outline: none; border-color: ${C.amber} !important; }
      `}</style>
    </div>
  );
}

function FieldInput({ field, value, error, onChange, onBlur }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{
        display: "flex", alignItems: "center",
        background: "#fff", borderRadius: 8,
        border: `1.5px solid ${error ? "#CC2E2E" : focused ? C.amber : "rgba(0,0,0,0.12)"}`,
        padding: "0 12px", transition: "border-color 0.15s",
      }}>
        <span style={{ fontSize: 16, marginRight: 10, flexShrink: 0 }}>{field.icon}</span>
        <div style={{ flex: 1, padding: "4px 0" }}>
          <div style={{
            fontSize: 10, marginBottom: 2, transition: "color 0.15s",
            color: error ? "#CC2E2E" : focused ? C.amber : "rgba(0,0,0,0.45)",
          }}>{field.label}</div>
          <input
            type={field.type} value={value}
            onChange={e => onChange(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => { setFocused(false); onBlur(); }}
            style={{
              width: "100%", border: "none", outline: "none",
              fontSize: 14, fontWeight: 500, color: "#1A1A1A",
              background: "transparent", padding: 0,
            }}
          />
        </div>
      </div>
      {error && (
        <div style={{ fontSize: 11, color: "#CC2E2E", marginTop: 4, paddingLeft: 4 }}>
          {error}
        </div>
      )}
    </div>
  );
}

function SectionHeader({ title, icon }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ fontSize: 18 }}>{icon}</span>
      <span style={{
        fontSize: 15, fontWeight: 700, color: C.dark,
        letterSpacing: 0.3, whiteSpace: "nowrap",
      }}>{title}</span>
      <div style={{ flex: 1, height: 1, background: "rgba(0,0,0,0.12)", marginLeft: 8 }} />
    </div>
  );
}

function Spinner() {
  return (
    <div style={{
      width: 22, height: 22,
      border: "2.5px solid rgba(255,255,255,0.3)",
      borderTopColor: "#fff", borderRadius: "50%",
      animation: "spin 0.7s linear infinite",
    }} />
  );
}

function LoadingScreen() {
  return (
    <div style={{
      minHeight: "100vh", display: "flex",
      alignItems: "center", justifyContent: "center",
      background: C.bg,
    }}>
      <Spinner />
    </div>
  );
}