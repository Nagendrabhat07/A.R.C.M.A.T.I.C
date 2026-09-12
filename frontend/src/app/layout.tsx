import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider, SignInButton, SignUpButton, Show, UserButton } from '@clerk/nextjs';
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Arcmatic Dashboard",
  description: "Advanced Application Security Monitoring Dashboard",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ClerkProvider>
          <header className="flex justify-end items-center p-4 gap-4 h-16 bg-white border-b shadow-sm">
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button className="text-sm font-semibold text-gray-700 hover:text-black">Sign in</button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button className="text-sm font-semibold bg-black text-white px-4 py-2 rounded-md hover:bg-gray-800 transition-colors">Sign up</button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <UserButton />
            </Show>
          </header>
          <main className="flex-1 bg-gray-50">
            {children}
          </main>
        </ClerkProvider>
      </body>
    </html>
  );
}
