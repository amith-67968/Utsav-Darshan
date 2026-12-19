import "./globals.css";
import Link from "next/link";
import SiteHeader from "../components/SiteHeader";

export const metadata = {
  title: "Utsav Darshan | Find the festivals around you",
  description: "Discover verified festivals, fairs and cultural events across India's cities.",
  openGraph: {
    title: "Utsav Darshan | Find the festivals around you",
    description: "Discover verified festivals, fairs and cultural events across India's cities.",
    type: "website",
  },
};

export const viewport = { themeColor: "#2a1830" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <SiteHeader />
        <div className="page-enter" id="main-content" tabIndex={-1}>
          {children}
        </div>
        <footer className="footer">
          <div className="shell footer-inner">
            <Link className="brand" href="/">
              <span className="brand-mark" aria-hidden="true">
                ✦
              </span>
              utsav darshan
            </Link>
            <span>Celebrating the places and traditions that bring us together.</span>
            <div className="footer-links">
              <Link href="/explore">Explore events</Link>
              <Link href="/calendar">Calendar</Link>
              <Link href="/contributor/submit">Share an event</Link>
            </div>
            <span>© {new Date().getFullYear()} Utsav Darshan</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
