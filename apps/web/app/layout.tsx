import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CohortFlow — Learn together. Build together. Grow together.',
  description: 'A cohort-based learning platform for students, instructors and mentors.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
