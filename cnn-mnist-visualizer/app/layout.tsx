import type { Metadata } from 'next';
import { Providers } from './providers';
import './styles/globals.css';

export const metadata: Metadata = {
    title: 'CNN MNIST Feature Visualization',
    description: 'Interactive visualization of CNN training across 45 epochs with feature map heatmaps',
    icons: {
        icon: '/favicon.ico',
    },
};

export const viewport = {
    width: 'device-width',
    initialScale: 1,
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <meta charSet="utf-8" />
            </head>
            <body>
                <Providers>
                    <div className="min-h-screen">
                        {children}
                    </div>
                </Providers>
            </body>
        </html>
    );
}
