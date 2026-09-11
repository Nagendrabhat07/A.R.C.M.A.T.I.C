import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] bg-white font-sans text-gray-900">
      <main className="flex flex-col items-center justify-center w-full max-w-4xl px-6 py-20 text-center">
        <div className="inline-flex items-center px-3 py-1 mb-6 text-sm font-medium rounded-full bg-blue-50 text-blue-600 border border-blue-100">
          <span className="w-2 h-2 mr-2 bg-blue-600 rounded-full animate-pulse"></span>
          Next-Generation AppSec
        </div>
        
        <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight mb-8">
          Welcome to <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">Arcmatic</span>
        </h1>
        
        <p className="max-w-2xl text-lg sm:text-xl text-gray-600 mb-10 leading-relaxed">
          The central hub for real-time security telemetry and automated threat defense. Connect your applications to the gateway instantly.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <SignInButton mode="modal">
            <button className="flex items-center justify-center w-full sm:w-auto px-8 py-3.5 text-base font-semibold text-white bg-black rounded-lg hover:bg-gray-800 transition-all shadow-lg hover:shadow-xl shadow-black/10">
              Get Started
            </button>
          </SignInButton>
          <Link 
            href="/dashboard"
            className="flex items-center justify-center w-full sm:w-auto px-8 py-3.5 text-base font-semibold text-gray-900 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}
