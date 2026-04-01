import './globals.css';
import ReduxProvider from '@/store/ReduxProvider';
import { AuthProvider } from '@/context/AuthContext';

export const metadata = {
  title: 'Class Booking',
  description: 'Book your class slots',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ReduxProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </ReduxProvider>
      </body>
    </html>
  );
}
