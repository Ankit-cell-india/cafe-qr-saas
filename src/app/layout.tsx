import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TableBrew — Smart QR Loyalty & AI Retention for Indian Cafes',
  description:
    'Capture walk-in cafe guests via table QR codes and bring them back with AI-crafted WhatsApp offers.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased">
        {children}
      </body>
    </html>
  );
}
