import "./globals.css";
import ClientLayout from '@/components/ClientLayout';

export const metadata = {
  title: "FHFMS - Fly Higher Financial Management",
  description: "Financial management system for Fly Higher",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ClientLayout>
          {children}
        </ClientLayout>
      </body>
    </html>
  );
}
