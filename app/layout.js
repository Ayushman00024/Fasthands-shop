import "./globals.css";
import "@/lib/firebase";
import ClientLayout from "@/components/ClientLayout";

export const metadata = { title: "Fasthands" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, fontFamily: "sans-serif" }}>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}