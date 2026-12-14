import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { themeToggleScript } from '../components/theme';
import './globals.css';

const deploymentHost = process.env.VERCEL_URL;

export const metadata: Metadata = {
  metadataBase: new URL(deploymentHost ? `https://${deploymentHost}` : 'http://localhost:3000'),
  title: 'Janus — Screen your AI before it screens people',
  description: 'Janus is an AI red team for any model that decides about people: it finds what can be gamed and who gets shut out, with every number from a reproducible run.',
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeToggleScript() }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
