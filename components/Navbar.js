"use client";

const C = {
  orange: "#FF6A3D",
  dark:   "#1A1A1A",
};

const NAV_ITEMS = [
  { label: "Home",   index: 0 },
  { label: "Browse", index: 1 },
  { label: "Sell",   index: 2 },
];

export default function Navbar({ currentIndex, onTap }) {
  return (
    <nav style={{
      position: "sticky", top: 0, zIndex: 50,
      background: "#fff",
      borderBottom: "1px solid rgba(0,0,0,0.05)",
      display: "flex", alignItems: "center",
      justifyContent: "space-between",
      padding: "0 12px",
      height: 56,
    }}>

      {/* Logo */}
      <span style={{
        fontSize: 17, fontWeight: 700, color: C.dark,
        letterSpacing: -0.3, flexShrink: 0,
      }}>
        Fasthands
      </span>

      {/* Nav items + profile */}
      <div style={{ display: "flex", alignItems: "center", gap: 2 }}>

        {/* Home / Browse / Sell */}
        {NAV_ITEMS.map(({ label, index }) => {
          const isActive = currentIndex === index;
          return (
            <button
              key={label}
              onClick={() => onTap(index)}
              style={{
                padding: "8px 12px",
                borderRadius: 10,
                border: "none",
                cursor: "pointer",
                background: isActive
                  ? `rgba(255,106,61,0.10)`
                  : "transparent",
                color: isActive ? C.orange : C.dark,
                fontSize: 14,
                fontWeight: isActive ? 600 : 400,
                transition: "all 0.18s",
                fontFamily: "inherit",
              }}
            >
              {label}
            </button>
          );
        })}

        <div style={{ width: 8 }} />

        {/* Profile avatar button */}
        <button
          onClick={() => onTap(3)}
          style={{
            background: "none", border: "none", cursor: "pointer",
            padding: 2, borderRadius: "50%",
            outline: currentIndex === 3
              ? `2px solid ${C.orange}`
              : "2px solid transparent",
            transition: "outline 0.2s",
          }}
        >
          <div style={{
            width: 28, height: 28, borderRadius: "50%",
            background: currentIndex === 3 ? C.orange : "#e5e5e5",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "background 0.2s",
          }}>
            <span style={{
              fontSize: 14,
              color: currentIndex === 3 ? "#fff" : C.dark,
            }}>👤</span>
          </div>
        </button>
      </div>
    </nav>
  );
}