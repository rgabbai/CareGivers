import './globals.css'
import type { Metadata } from 'next'
import { Providers } from './providers'

export const metadata: Metadata = {
  title: 'CaregiversApp',
  description: 'MVP with Google Sheets backend',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <div className="max-w-6xl mx-auto p-6">
            <header className="mb-6 flex items-center justify-between">
              <h1 className="text-2xl font-semibold">CaregiversApp</h1>
              <a className="text-sm text-blue-600 hover:underline" href="https://github.com/" target="_blank">Docs</a>
            </header>
            {children}
          </div>
        </Providers>
      </body>
    </html>
  )
}

