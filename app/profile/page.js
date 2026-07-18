"use client";
export const dynamic = "force-dynamic";

import { useState, useEffect } from "react";
import { db }        from "@/lib/firebase";
import { getAuth }   from "firebase/auth";
import {
  GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged,
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { useRouter } from "next/navigation";

const auth = getAuth();

// ── COLORS ────────────────────────────────────────────────────────────────────
const C = { amber: "#F5A623", dark: "#0A0A0A", bg: "#F4F1EC" };

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const [authUser,  setAuthUser]  = useState(undefined);
  const [profile,   setProfile]   = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => setAuthUser(user ?? null));
    return unsub;
  }, []);

  useEffect(() => {
    if (!authUser) { setProfile(null); return; }
    const unsub = onSnapshot(doc(db, "users", authUser.uid), snap => {
      const data = snap.data();
      if (snap.exists() && data?.isProfileComplete) {
        setProfile(data);
      } else {
        setProfile(null);
        router.push("/profile/edit"); // ← redirect if no complete profile
      }
    });
    return unsub;
  }, [authUser]);

  async function handleGoogleSignIn() {
    setIsLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      // routing is now handled by onSnapshot above
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setProfile(null);
  }

  if (authUser === undefined) return <SkeletonScreen />;
  if (!authUser)              return <SignInScreen isLoading={isLoading} onSignIn={handleGoogleSignIn} />;
  if (!profile)               return <SkeletonScreen name={authUser.displayName} />;

  return <ProfileView profile={profile} uid={authUser.uid} onSignOut={handleSignOut} />;
}

// ── SIGN-IN SCREEN ────────────────────────────────────────────────────────────
function SignInScreen({ isLoading, onSignIn }) {
  return (
    <div style={{
      minHeight: "100vh", background: C.dark,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "0 32px",
    }}>
      <div style={{ textAlign: "center", width: "100%", maxWidth: 360 }}>
        <div style={{
          width: 72, height: 72, borderRadius: 20, background: C.amber,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 40, margin: "0 auto",
        }}>⚡</div>

        <div style={{ height: 24 }} />

        <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -0.5, lineHeight: 1.1 }}>
          <span style={{ color: "#fff" }}>fast</span>
          <span style={{ color: C.amber }}>hands</span>
        </div>

        <p style={{ margin: "8px 0 0", color: "rgba(255,255,255,0.38)", fontSize: 14 }}>
          Buy &amp; Sell. Safe &amp; Fast.
        </p>

        <div style={{ height: 56 }} />

        {isLoading ? (
          <Spinner color={C.amber} size={32} />
        ) : (
          <button onClick={onSignIn} style={{
            width: "100%", padding: "16px 24px", borderRadius: 12, border: "none",
            background: "#fff", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 12,
            boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
          }}>
            <span style={{ fontSize: 20, fontWeight: 800, color: "#EA4335" }}>G</span>
            <span style={{ fontSize: 15, fontWeight: 600, color: "#1A1A1A" }}>
              Continue with Google
            </span>
          </button>
        )}

        <p style={{ marginTop: 20, color: "rgba(255,255,255,0.24)", fontSize: 11, lineHeight: 1.5 }}>
          Your data is safe. Payments are escrow-protected.
        </p>
      </div>
    </div>
  );
}

// ── SKELETON SCREEN ───────────────────────────────────────────────────────────
function SkeletonScreen({ name }) {
  return (
    <div style={{ minHeight: "100vh", background: C.bg }}>
      <div style={{
        background: C.dark, padding: "60px 20px 32px",
        display: "flex", flexDirection: "column", alignItems: "center", gap: 0,
      }}>
        <AvatarIcon size={88} />
        <div style={{ height: 14 }} />
        {name
          ? <div style={{ color: "#fff", fontSize: 20, fontWeight: 700 }}>{name}</div>
          : <Shimmer width={140} height={20} />}
        <div style={{ height: 8 }} />
        <Shimmer width={100} height={13} />
      </div>
      <div style={{ padding: 16 }}>
        <div style={{
          background: "#fff", borderRadius: 16, padding: 16,
          display: "flex", flexDirection: "column", gap: 16,
        }}>
          {[0,1,2,3].map(i => <SkeletonRow key={i} />)}
        </div>
      </div>
    </div>
  );
}

// ── PROFILE VIEW ──────────────────────────────────────────────────────────────
function ProfileView({ profile, uid, onSignOut }) {
  const router = useRouter();
  const location = [profile.city, profile.state].filter(Boolean).join(", ");

  return (
    <div style={{ minHeight: "100vh", background: C.bg }}>
      <div style={{ background: C.dark, position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{
          display: "flex", justifyContent: "flex-end", gap: 4,
          padding: "8px 12px 0",
        }}>
          <IconBtn emoji="✏️" color={C.amber} onClick={() => router.push("/profile/edit")} />
          <IconBtn emoji="🚪" color="rgba(255,255,255,0.38)" onClick={onSignOut} />
        </div>
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          padding: "16px 20px 32px",
        }}>
          <AvatarIcon size={88} />
          <div style={{ height: 14 }} />
          <div style={{ color: "#fff", fontSize: 20, fontWeight: 700, letterSpacing: -0.3 }}>
            {profile.name}
          </div>
          {location && (
            <div style={{ color: "rgba(255,255,255,0.38)", fontSize: 13, marginTop: 4 }}>
              {location}
            </div>
          )}
        </div>
      </div>

      <div style={{ padding: "16px 16px 48px", display: "flex", flexDirection: "column", gap: 12 }}>
        <SectionCard label="Contact">
          <DetailRow icon="📧" iconBg="#E6F0FB" label="Email"  value={profile.email} />
          <DetailRow icon="📞" iconBg="#E8F5E9" label="Phone"  value={profile.phone} isLast />
        </SectionCard>

        <SectionCard label="Address">
          <DetailRow icon="🏘️" iconBg="#F3E5F5" label="Street / Locality" value={profile.street} />
          <DetailRow icon="🏙️" iconBg="#FFF0D6" label="City"    value={profile.city} />
          <DetailRow icon="🗺️" iconBg="#E6F5EE" label="State"   value={profile.state} />
          <DetailRow icon="📍" iconBg="#FFEBEE" label="Pincode" value={profile.pincode} isLast />
        </SectionCard>

        <div>
          <SectionTitle>MY LISTINGS</SectionTitle>
          <button onClick={() => router.push("/profile/listings")} style={{
            width: "100%", background: "#fff", border: "1px solid rgba(0,0,0,0.06)",
            borderRadius: 16, padding: "14px 16px", cursor: "pointer",
            display: "flex", alignItems: "center", gap: 14, textAlign: "left",
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: 9, background: "#FFF0D6",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16,
            }}>🏪</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#1A1A1A" }}>My Listings</div>
              <div style={{ fontSize: 11, color: "#AAAAAA" }}>View, manage &amp; delete your posts</div>
            </div>
            <span style={{ color: "#CCC", fontSize: 18 }}>›</span>
          </button>
        </div>

        <button onClick={onSignOut} style={{
          width: "100%", background: "#fff", border: "1px solid rgba(0,0,0,0.06)",
          borderRadius: 12, padding: "14px", cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          color: "#E53935", fontSize: 14, fontWeight: 600,
        }}>
          🚪 Sign Out
        </button>
      </div>
    </div>
  );
}

// ── SUB-COMPONENTS ────────────────────────────────────────────────────────────
function AvatarIcon({ size = 88 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: "#1A1A1A",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.52,
    }}>🐻</div>
  );
}

function SectionCard({ label, children }) {
  return (
    <div>
      <SectionTitle>{label}</SectionTitle>
      <div style={{
        background: "#fff", borderRadius: 16,
        border: "1px solid rgba(0,0,0,0.06)",
      }}>{children}</div>
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 700, color: "rgba(0,0,0,0.38)",
      letterSpacing: 1.2, textTransform: "uppercase",
      paddingLeft: 4, marginBottom: 8,
    }}>{children}</div>
  );
}

function DetailRow({ icon, iconBg, label, value, isLast }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 14,
      padding: "14px 16px",
      borderBottom: isLast ? "none" : "1px solid rgba(0,0,0,0.05)",
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: 9, background: iconBg, flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15,
      }}>{icon}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 10, color: "rgba(0,0,0,0.38)", letterSpacing: 0.3 }}>{label}</div>
        <div style={{
          fontSize: 14, fontWeight: 500, color: "#1A1A1A",
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>{value || "—"}</div>
      </div>
    </div>
  );
}

function SkeletonRow() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(0,0,0,0.06)" }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ width: 50, height: 10, borderRadius: 4, background: "rgba(0,0,0,0.06)" }} />
        <div style={{ width: 130, height: 14, borderRadius: 4, background: "rgba(0,0,0,0.08)" }} />
      </div>
    </div>
  );
}

function Shimmer({ width, height, radius = 8 }) {
  return (
    <div style={{
      width, height, borderRadius: radius,
      background: "linear-gradient(90deg, #1e1e1e 25%, #2a2a2a 50%, #1e1e1e 75%)",
      backgroundSize: "200% 100%",
      animation: "shimmer 1.4s infinite",
    }} />
  );
}

function IconBtn({ emoji, color, onClick }) {
  return (
    <button onClick={onClick} style={{
      background: "none", border: "none", cursor: "pointer",
      color, fontSize: 18, padding: "6px 8px",
    }}>{emoji}</button>
  );
}

function Spinner({ color = "#fff", size = 24 }) {
  return (
    <div style={{
      width: size, height: size,
      border: `3px solid rgba(255,255,255,0.15)`,
      borderTopColor: color,
      borderRadius: "50%",
      animation: "spin 0.7s linear infinite",
      margin: "0 auto",
    }} />
  );
}