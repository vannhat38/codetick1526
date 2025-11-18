import './globals.css';
import 'antd/dist/reset.css';
import { optimisticFont } from './fonts';

export { generateMetadata } from './generateMetadata';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${optimisticFont.variable}`} >
        {children}
      </body>
    </html>
  );
}
