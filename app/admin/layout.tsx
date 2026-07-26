import type { Metadata } from 'next';

// Distinct tab title — the host runs admin and public side by side.
export const metadata: Metadata = { title: 'FriYAY 100 — Admin' };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
