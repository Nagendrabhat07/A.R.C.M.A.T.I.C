import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { Shield, ChevronRight, Code, Box, Layers, Zap, Lock, TerminalSquare, LayoutGrid, CheckCircle, Copy, Activity } from "lucide-react";

export default async function Home() {
  const { userId } = await auth();
  const isSignedIn = !!userId;

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-gray-300 font-sans selection:bg-cyan-500/30 overflow-x-hidden">
      
      {/* NAVBAR */}
      <nav className="fixed top-0 inset-x-0 h-16 z-50 bg-[#0A0A0A]/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-cyan-400" />
              <span className="font-bold text-white tracking-wide">ARCMATIC</span>
            </Link>
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-400">
              <Link href="#product" className="hover:text-white transition-colors">Product</Link>
              <Link href="#sdk" className="hover:text-white transition-colors">SDK</Link>
              <Link href="/dashboard" className="hover:text-white transition-colors">Projects</Link>
              <Link href="#docs" className="hover:text-white transition-colors">Documentation</Link>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Link href="https://github.com" target="_blank" className="text-gray-400 hover:text-white transition-colors hidden md:block">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" /></svg>
            </Link>
            {!isSignedIn ? (
              <SignInButton mode="modal">
                <button className="text-sm font-medium bg-white text-black px-4 py-2 rounded-md hover:bg-gray-200 transition-colors">
                  Get Started
                </button>
              </SignInButton>
            ) : (
              <Link href="/dashboard" className="text-sm font-medium bg-white text-black px-4 py-2 rounded-md hover:bg-gray-200 transition-colors">
                Dashboard
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden">
        {/* Abstract Background Elements */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute inset-0 bg-[url('https://transparenttextures.com/patterns/stardust.png')] opacity-20 pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-6 relative z-10 grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-gray-300">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              SECURITY INFRASTRUCTURE
            </div>
            <h1 className="text-5xl md:text-7xl font-bold text-white tracking-tight leading-tight">
              Build safer applications <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">with Arcmatic.</span>
            </h1>
            <p className="text-lg text-gray-400 max-w-lg leading-relaxed">
              Monitor, analyze and protect applications through a simple developer-first SDK. Real-time telemetry meets spatial threat intelligence.
            </p>
            <div className="flex items-center gap-4">
              {!isSignedIn ? (
                <SignInButton mode="modal">
                  <button className="flex items-center gap-2 bg-white text-black px-6 py-3 rounded-md font-medium hover:bg-gray-200 transition-colors">
                    Get Started <ChevronRight className="w-4 h-4" />
                  </button>
                </SignInButton>
              ) : (
                <Link href="/dashboard" className="flex items-center gap-2 bg-white text-black px-6 py-3 rounded-md font-medium hover:bg-gray-200 transition-colors">
                  Go to Dashboard <ChevronRight className="w-4 h-4" />
                </Link>
              )}
              <Link href="#sdk" className="flex items-center gap-2 bg-white/5 text-white border border-white/10 px-6 py-3 rounded-md font-medium hover:bg-white/10 transition-colors">
                View SDK <TerminalSquare className="w-4 h-4" />
              </Link>
            </div>
          </div>
          
          <div className="relative h-[400px] w-full flex items-center justify-center">
            {/* Visual Abstraction of Architecture */}
            <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/5 to-transparent rounded-2xl border border-white/5 backdrop-blur-sm" />
            <div className="relative z-10 flex flex-col gap-6 items-center">
              <div className="w-48 h-16 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center gap-3 shadow-2xl">
                <LayoutGrid className="w-5 h-5 text-gray-400" />
                <span className="font-mono text-sm text-gray-300">Your App</span>
              </div>
              <div className="w-px h-8 bg-gradient-to-b from-cyan-400 to-transparent relative">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 bg-cyan-400 rounded-full animate-ping" />
              </div>
              <div className="w-64 h-20 bg-[#0A0A0A] border border-cyan-500/30 rounded-lg flex items-center justify-center gap-4 shadow-[0_0_30px_rgba(6,182,212,0.15)] z-10">
                <Shield className="w-6 h-6 text-cyan-400" />
                <div className="flex flex-col">
                  <span className="font-mono text-sm text-white">@arcmatic/sdk</span>
                  <span className="text-[10px] text-cyan-400 uppercase tracking-widest">Telemetry Stream</span>
                </div>
              </div>
              <div className="w-px h-8 bg-gradient-to-t from-blue-500 to-transparent" />
              <div className="w-48 h-16 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center gap-3 shadow-2xl">
                <Box className="w-5 h-5 text-blue-400" />
                <span className="font-mono text-sm text-gray-300">Arcmatic ML</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SDK SECTION */}
      <section id="sdk" className="py-24 bg-[#0F0F0F] border-y border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
                One SDK. <br />
                <span className="text-gray-500">Security built into your application.</span>
              </h2>
              <p className="text-gray-400 text-lg mb-8 leading-relaxed">
                Connect your application to the Arcmatic network in seconds. The SDK automatically intercepts threats, monitors telemetry, and secures your endpoints without slowing down your app.
              </p>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-gray-300">Lightweight Node.js & Express integration</p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-gray-300">Zero-config threat interception</p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-gray-300">Full TypeScript support out of the box</p>
                </div>
              </div>
            </div>

            <div className="bg-[#050505] rounded-xl border border-white/10 overflow-hidden shadow-2xl">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-[#0A0A0A]">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
                <span className="ml-2 font-mono text-xs text-gray-500">server.ts</span>
              </div>
              <div className="p-6 overflow-x-auto text-sm font-mono leading-relaxed">
                <span className="text-purple-400">import</span> {"{ ArcmaticSDK }"} <span className="text-purple-400">from</span> <span className="text-green-300">"@arcmatic/sdk"</span>;<br/><br/>
                <span className="text-gray-500">// Initialize the SDK with your credentials</span><br/>
                <span className="text-purple-400">const</span> sdk = <span className="text-purple-400">new</span> <span className="text-blue-400">ArcmaticSDK</span>({"{"}<br/>
                &nbsp;&nbsp;apiKey: process.env.<span className="text-orange-300">ARCMATIC_API_KEY</span>,<br/>
                &nbsp;&nbsp;projectId: process.env.<span className="text-orange-300">ARCMATIC_PROJECT_ID</span><br/>
                {"}"});<br/><br/>
                <span className="text-gray-500">// Attach to your application</span><br/>
                sdk.<span className="text-blue-400">init</span>(app);
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PACKAGE SECTION */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <Box className="w-12 h-12 text-cyan-400 mx-auto mb-6" />
          <h2 className="text-3xl font-bold text-white mb-4">@arcmatic/sdk</h2>
          <p className="text-gray-400 mb-8 max-w-2xl mx-auto">
            The official Node.js client for Arcmatic. Open source, thoroughly tested, and designed for optimal performance.
          </p>
          
          <div className="inline-flex items-center bg-[#050505] border border-white/10 rounded-lg p-1 shadow-lg max-w-md w-full mx-auto mb-8">
            <div className="flex-1 font-mono text-sm text-gray-300 px-4 py-3 text-left">
              npm install @arcmatic/sdk
            </div>
            <button className="p-3 text-gray-400 hover:text-white bg-white/5 rounded-md transition-colors">
              <Copy className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-4">
            <Link href="https://www.npmjs.com" target="_blank" className="text-sm font-medium text-gray-400 hover:text-white transition-colors">View on npm →</Link>
            <span className="text-gray-700">•</span>
            <Link href="https://github.com" target="_blank" className="text-sm font-medium text-gray-400 hover:text-white transition-colors">View Source →</Link>
          </div>
        </div>
      </section>

      {/* FEATURES GRID */}
      <section className="py-24 bg-[#0F0F0F] border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <div className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">Enterprise Capabilities</h2>
            <p className="text-gray-400 max-w-2xl">
              Everything you need to secure modern infrastructure, packaged into a beautiful developer experience.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Code, title: "SDK Integration", desc: "Drop-in middleware for Node.js environments. Zero complex routing." },
              { icon: Activity, title: "Security Telemetry", desc: "Real-time stream of HTTP events, resources, and structural patterns." },
              { icon: Lock, title: "Threat Detection", desc: "Identifies XSS, SQLi, and Path Traversal before they hit your logic." },
              { icon: Zap, title: "ML Analysis", desc: "Backend Python-based ML engine analyzes payloads for anomalies." },
              { icon: Layers, title: "Developer Architecture", desc: "Built by developers, for developers. No bulky enterprise agents." },
              { icon: Shield, title: "Privacy Aware", desc: "Pushes structural metrics, never exposing sensitive user data or passwords." },
            ].map((f, i) => (
              <div key={i} className="p-6 rounded-xl bg-white/5 border border-white/5 hover:border-cyan-500/30 transition-colors">
                <f.icon className="w-6 h-6 text-cyan-400 mb-4" />
                <h3 className="text-white font-medium mb-2">{f.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DEVELOPER EXPERIENCE */}
      <section className="py-32">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-16">Integration in three steps</h2>
          
          <div className="grid md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-6 left-[20%] right-[20%] h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            
            <div className="relative">
              <div className="w-12 h-12 rounded-full bg-[#050505] border border-white/10 flex items-center justify-center font-mono text-cyan-400 mx-auto mb-6 relative z-10">01</div>
              <h3 className="text-white font-bold mb-2">INSTALL</h3>
              <p className="text-sm text-gray-400 font-mono bg-white/5 p-2 rounded inline-block">npm i @arcmatic/sdk</p>
            </div>
            
            <div className="relative">
              <div className="w-12 h-12 rounded-full bg-[#050505] border border-white/10 flex items-center justify-center font-mono text-cyan-400 mx-auto mb-6 relative z-10">02</div>
              <h3 className="text-white font-bold mb-2">CONFIGURE</h3>
              <p className="text-sm text-gray-400">Add API Key and Project ID to .env</p>
            </div>
            
            <div className="relative">
              <div className="w-12 h-12 rounded-full bg-[#050505] border border-white/10 flex items-center justify-center font-mono text-cyan-400 mx-auto mb-6 relative z-10">03</div>
              <h3 className="text-white font-bold mb-2">INITIALIZE</h3>
              <p className="text-sm text-gray-400 font-mono bg-white/5 p-2 rounded inline-block">sdk.init(app)</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="py-24 bg-gradient-to-b from-cyan-900/10 to-transparent border-t border-cyan-500/10">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">Ready to build with Arcmatic?</h2>
          <p className="text-gray-400 mb-8 text-lg">
            Start protecting your application with a few lines of code.
          </p>
          <div className="flex items-center justify-center gap-4">
            {!isSignedIn ? (
              <SignInButton mode="modal">
                <button className="bg-white text-black px-8 py-3 rounded-md font-medium hover:bg-gray-200 transition-colors">
                  Get Started
                </button>
              </SignInButton>
            ) : (
              <Link href="/dashboard" className="bg-white text-black px-8 py-3 rounded-md font-medium hover:bg-gray-200 transition-colors">
                Go to Dashboard
              </Link>
            )}
            <Link href="#docs" className="bg-white/5 text-white border border-white/10 px-8 py-3 rounded-md font-medium hover:bg-white/10 transition-colors">
              Read Documentation
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/5 bg-[#050505] py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-gray-500" />
            <span className="font-bold text-gray-400 tracking-wide">ARCMATIC</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-gray-500">
            <Link href="#product" className="hover:text-white transition-colors">Product</Link>
            <Link href="#sdk" className="hover:text-white transition-colors">SDK</Link>
            <Link href="/dashboard" className="hover:text-white transition-colors">Projects</Link>
            <Link href="https://github.com" className="hover:text-white transition-colors">GitHub</Link>
            <Link href="https://npmjs.com" className="hover:text-white transition-colors">npm</Link>
          </div>
          <div className="text-sm text-gray-600">
            © 2026 ARCMATIC
          </div>
        </div>
      </footer>
    </div>
  );
}
