import './globals.css';

export const metadata = {
  title: 'Exam Portal',
  description: 'Upload and manage exam papers',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
