import './theme.css';
import './globals.css';
import { Providers } from './providers';
import localFont from 'next/font/local';
import { ToastContainer, Bounce } from 'react-toastify';

const gatur = localFont({
  src: './fonts/Gatur-Black.woff2',
  variable: '--font-gatur',
  weight: '700'
});

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${gatur.variable} antialiased max-w-[100vw] overflow-x-hidden`} suppressHydrationWarning>
        <Providers>
          {children}
          <ToastContainer
            position="top-center"
            autoClose={5000}
            hideProgressBar
            newestOnTop={false}
            closeOnClick={true}
            rtl={false}
            pauseOnFocusLoss={false}
            draggable
            pauseOnHover={false}
            theme="dark"
            transition={Bounce}
          />
        </Providers>
      </body>
    </html>
  );
}
