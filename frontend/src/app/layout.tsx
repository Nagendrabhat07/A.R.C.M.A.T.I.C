import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from '@clerk/nextjs';
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ARCMATIC | Security Monitor",
  description: "Advanced Application Security Monitoring Dashboard",
};

import { dark } from "@clerk/themes";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.className} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#05070B] text-gray-300 selection:bg-cyan-500/30">
        <ClerkProvider 
          appearance={{
            // @ts-ignore
            baseTheme: dark,
            // @ts-ignore
            variables: { 
              colorPrimary: '#06b6d4', 
              colorBackground: '#0B0F16', 
              colorText: 'white',
              colorTextSecondary: '#a1a1aa',
              colorInputText: 'white'
            } as any,
            elements: { 
              card: 'border border-white/5 shadow-2xl bg-[#0B0F16]',
              headerTitle: 'text-white',
              headerSubtitle: 'text-gray-400',
              formFieldLabel: 'text-gray-300',
              formFieldInput: 'bg-black border border-white/10 text-white',
              socialButtonsBlockButton: 'border border-white/10 text-white hover:bg-white/5',
              socialButtonsBlockButtonText: 'text-white font-medium',
              dividerLine: 'bg-white/10',
              dividerText: 'text-gray-500',
              footerActionText: 'text-gray-400',
              footerActionLink: 'text-cyan-400 hover:text-cyan-300',
              identityPreviewText: 'text-white',
              formFieldWarningText: 'text-yellow-400',
              formFieldErrorText: 'text-red-400'
            }
          }}
        >
          <main className="flex-1 flex flex-col">
            {children}
          </main>
        </ClerkProvider>
      </body>
    </html>
  );
}
