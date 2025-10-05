import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
});

export const metadata = {
  title: "VibeSync",
  description: "Watch. Chat. Vibe — Together.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${poppins.variable} antialiased bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#334155] text-white`}
        suppressHydrationWarning
      >
        <div className="min-h-screen flex flex-col items-center justify-center bg-[rgba(255,255,255,0.03)] backdrop-blur-lg p-6">
          {children}
        </div>
      </body>
    </html>
  );
}
