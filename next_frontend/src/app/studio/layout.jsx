import "./studio.css";

export const metadata = {
  title: "PathUp CMS — Education Data Management",
  description: "Internal editorial, verification, and educational data management studio for PathUp.",
  robots: { index: false, follow: false },
};

export default function StudioRootLayout({ children }) {
  return <>{children}</>;
}
