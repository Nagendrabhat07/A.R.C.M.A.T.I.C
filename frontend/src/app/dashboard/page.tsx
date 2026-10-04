'use client';

import { useAuth, UserButton } from "@clerk/nextjs";
import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Shield, 
  Server, 
  Copy, 
  CheckCircle2,
  Plus,
  TerminalSquare,
  MoreVertical,
  ArrowRight,
  Loader2,
  Code2
} from "lucide-react";

// apiKey is OPTIONAL — GET /api/v1/projects never returns it.
// It is only present when a project was JUST created in the current session.
type Project = {
  projectId: string;
  apiKey?: string;
  appName: string;
  createdAt: string;
};

export default function Dashboard() {
  const { getToken } = useAuth();

  const [activeTab, setActiveTab] = useState<"overview" | "settings">("overview");
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [newAppName, setNewAppName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [copiedField, setCopiedField] = useState<"projectId" | "apiKey" | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // -------------------------------------------------------
  // Fetch Projects
  // -------------------------------------------------------
  const fetchProjects = async (): Promise<Project[]> => {
    try {
      const token = await getToken();
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
      const res = await fetch(`${API_URL}/api/v1/projects`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        return data.projects as Project[];
      }
    } catch (err) {
      console.error("Failed to fetch projects", err);
    }
    return [];
  };

  useEffect(() => {
    fetchProjects().then((fetched) => {
      setProjects(fetched);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // -------------------------------------------------------
  // Create Project
  // -------------------------------------------------------
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAppName.trim()) return;

    setIsCreating(true);
    try {
      const token = await getToken();
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
      const res = await fetch(`${API_URL}/api/v1/projects/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ appName: newAppName })
      });

      if (res.ok) {
        const data = await res.json();
        const createdName = newAppName;
        setNewAppName("");

        const fetched = await fetchProjects();
        const merged: Project[] = fetched.map((p) =>
          p.projectId === data.projectId ? { ...p, apiKey: data.apiKey } : p
        );

        setProjects(merged);
        const newProject: Project = {
          appName: createdName,
          projectId: data.projectId,
          apiKey: data.apiKey,
          createdAt: merged.find((p) => p.projectId === data.projectId)?.createdAt
            ?? new Date().toISOString()
        };
        setActiveProject(newProject);
      }
    } catch (err) {
      console.error("Failed to create project", err);
    } finally {
      setIsCreating(false);
    }
  };

  // -------------------------------------------------------
  // Copy to clipboard helper
  // -------------------------------------------------------
  const copyToClipboard = (text: string | undefined, field: "projectId" | "apiKey") => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    });
  };

  const hasApiKey = Boolean(activeProject?.apiKey);

  if (!isClient) return null; // Hydration fix

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-gray-300 font-sans selection:bg-cyan-500/30">
      
      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 bg-[#0A0A0A]/80 backdrop-blur-md border-b border-white/5 h-16">
        <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-cyan-400" />
              <span className="font-bold text-white tracking-wide">ARCMATIC</span>
            </Link>
            <div className="hidden md:flex items-center gap-6 text-sm font-medium">
              <span onClick={() => { setActiveTab("overview"); setActiveProject(null); }} className={`cursor-pointer transition-colors ${activeTab === "overview" ? "text-white" : "text-gray-500 hover:text-gray-300"}`}>Overview</span>
              <span onClick={() => { setActiveTab("settings"); setActiveProject(null); }} className={`cursor-pointer transition-colors ${activeTab === "settings" ? "text-white" : "text-gray-500 hover:text-gray-300"}`}>Settings</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500 hidden md:block border-r border-white/10 pr-4">Developer Console</span>
            <UserButton appearance={{ elements: { userButtonAvatarBox: 'w-8 h-8' } }} />
          </div>
        </div>
      </nav>

      {/* MAIN LAYOUT */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        
        {/* CREATE / ACTIVE PROJECT MODAL-LIKE VIEW */}
        {activeTab === "settings" && !activeProject && (
          <div className="space-y-8 max-w-4xl">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Account Settings</h1>
              <p className="text-gray-400">Manage your personal account preferences and billing.</p>
            </div>
            
            <div className="bg-[#111] border border-white/5 rounded-xl p-8 space-y-8">
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white">Profile</h3>
                <div className="flex items-center gap-4">
                  <UserButton appearance={{ elements: { userButtonAvatarBox: 'w-16 h-16' } }} />
                  <div>
                    <button className="bg-white/5 border border-white/10 hover:bg-white/10 text-white px-4 py-2 rounded-md text-sm transition-colors">
                      Manage via Clerk
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-8 border-t border-white/5 space-y-4">
                <h3 className="text-lg font-bold text-white">Billing & Plan</h3>
                <div className="bg-black border border-white/5 rounded-lg p-6 flex justify-between items-center">
                  <div>
                    <h4 className="text-white font-medium mb-1">Developer Tier</h4>
                    <p className="text-sm text-gray-500">Free forever. 10,000 requests/month.</p>
                  </div>
                  <button className="bg-white text-black font-medium px-4 py-2 rounded-md text-sm hover:bg-gray-200 transition-colors">
                    Upgrade
                  </button>
                </div>
              </div>

              <div className="pt-8 border-t border-white/5 space-y-4">
                <h3 className="text-lg font-bold text-red-500">Danger Zone</h3>
                <div className="border border-red-500/20 rounded-lg p-6 flex justify-between items-center">
                  <div>
                    <h4 className="text-white font-medium mb-1">Delete Account</h4>
                    <p className="text-sm text-gray-500">Permanently remove your account and all projects.</p>
                  </div>
                  <button className="bg-red-500/10 text-red-500 border border-red-500/20 font-medium px-4 py-2 rounded-md text-sm hover:bg-red-500 hover:text-white transition-colors">
                    Delete Account
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "overview" && (
          activeProject ? (
            <div className="mb-12">

            <button 
              onClick={() => setActiveProject(null)}
              className="text-sm text-gray-500 hover:text-white mb-6 flex items-center gap-2 transition-colors"
            >
              ← Back to all projects
            </button>
            
            <div className="grid md:grid-cols-3 gap-8">
              {/* Project Info */}
              <div className="md:col-span-1 space-y-6">
                <div className="bg-[#111] border border-white/5 rounded-xl p-6 shadow-xl">
                  <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center mb-6">
                    <Server className="w-6 h-6 text-cyan-400" />
                  </div>
                  <h1 className="text-2xl font-bold text-white mb-2">{activeProject.appName}</h1>
                  <p className="text-sm text-gray-500 mb-6">Connected to Arcmatic Network</p>
                  
                  <div className="space-y-4">
                    <div>
                      <div className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-1">Status</div>
                      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-green-500/10 text-green-400 text-xs font-medium border border-green-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400" /> Secure
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-1">Created</div>
                      <div className="text-sm text-gray-300">{new Date(activeProject.createdAt).toLocaleDateString()}</div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#111] border border-white/5 rounded-xl p-6 shadow-xl">
                  <h3 className="text-sm font-bold text-white mb-4">API Credentials</h3>
                  
                  <div className="space-y-4 font-mono text-sm">
                    <div className="space-y-2">
                      <div className="text-[10px] text-gray-500 uppercase font-sans font-bold flex justify-between">
                        Project ID
                        <button onClick={() => copyToClipboard(activeProject.projectId, "projectId")} className="text-cyan-400 hover:text-cyan-300">
                          {copiedField === "projectId" ? "Copied!" : "Copy"}
                        </button>
                      </div>
                      <div className="bg-black border border-white/10 p-3 rounded text-gray-300 break-all">
                        {activeProject.projectId}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[10px] text-gray-500 uppercase font-sans font-bold flex justify-between">
                        API Key
                        {hasApiKey && (
                          <button onClick={() => copyToClipboard(activeProject.apiKey, "apiKey")} className="text-cyan-400 hover:text-cyan-300">
                            {copiedField === "apiKey" ? "Copied!" : "Copy"}
                          </button>
                        )}
                      </div>
                      <div className="bg-black border border-white/10 p-3 rounded text-gray-300 break-all">
                        {hasApiKey ? (
                          <span className="text-green-400">{activeProject.apiKey}</span>
                        ) : (
                          <span className="text-gray-600 font-sans italic text-xs">Hidden for security. Create a new project for a new key.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* SDK Setup */}
              <div className="md:col-span-2 space-y-6">
                <div className="bg-[#111] border border-white/5 rounded-xl p-8 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-32 bg-cyan-500/5 blur-[100px] pointer-events-none" />
                  
                  <div className="flex items-center gap-3 mb-8">
                    <TerminalSquare className="w-5 h-5 text-gray-400" />
                    <h2 className="text-lg font-bold text-white">SDK Quickstart</h2>
                  </div>

                  <div className="space-y-8 relative z-10">
                    <div>
                      <div className="flex items-center gap-4 mb-3">
                        <div className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xs text-gray-400 font-mono">1</div>
                        <h3 className="text-sm font-medium text-white">Install the package</h3>
                      </div>
                      <div className="ml-10 bg-black border border-white/5 p-4 rounded-lg font-mono text-sm text-gray-300">
                        npm install @arcmatic/sdk
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-4 mb-3">
                        <div className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xs text-gray-400 font-mono">2</div>
                        <h3 className="text-sm font-medium text-white">Initialize in your app</h3>
                      </div>
                      <div className="ml-10 bg-black border border-white/5 p-5 rounded-lg font-mono text-sm overflow-x-auto leading-relaxed">
                        <span className="text-purple-400">import</span> {"{ ArcmaticSDK }"} <span className="text-purple-400">from</span> <span className="text-green-300">"@arcmatic/sdk"</span>;<br/><br/>
                        <span className="text-purple-400">const</span> sdk = <span className="text-purple-400">new</span> <span className="text-blue-400">ArcmaticSDK</span>({"{"}<br/>
                        &nbsp;&nbsp;apiKey: <span className="text-green-300">"{hasApiKey ? activeProject.apiKey : "your_api_key"}"</span>,<br/>
                        &nbsp;&nbsp;projectId: <span className="text-green-300">"{activeProject.projectId}"</span><br/>
                        {"}"});<br/><br/>
                        sdk.<span className="text-blue-400">init</span>(app);
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* PROJECTS OVERVIEW */
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h1 className="text-3xl font-bold text-white mb-2">Projects</h1>
                <p className="text-gray-400">Manage your applications and security infrastructure.</p>
              </div>
              
              <form onSubmit={handleCreateProject} className="flex w-full md:w-auto gap-2">
                <input
                  type="text"
                  placeholder="New project name"
                  value={newAppName}
                  onChange={(e) => setNewAppName(e.target.value)}
                  className="bg-[#111] border border-white/10 focus:border-cyan-500/50 outline-none px-4 py-2 rounded-md text-sm text-white placeholder-gray-600 transition-colors w-full md:w-64"
                />
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex items-center gap-2 bg-white text-black font-medium px-4 py-2 rounded-md text-sm hover:bg-gray-200 transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Create
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.length === 0 ? (
                <div className="col-span-full border border-dashed border-white/10 rounded-xl p-12 flex flex-col items-center justify-center text-center">
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-4">
                    <Code2 className="w-6 h-6 text-gray-500" />
                  </div>
                  <h3 className="text-lg font-medium text-white mb-2">No projects found</h3>
                  <p className="text-gray-500 max-w-sm mb-6">Create a project to generate an API key and integrate the Arcmatic SDK into your application.</p>
                </div>
              ) : (
                projects.map(p => (
                  <div 
                    key={p.projectId}
                    onClick={() => setActiveProject(p)}
                    className="bg-[#111] border border-white/5 hover:border-cyan-500/30 rounded-xl p-6 cursor-pointer transition-all hover:shadow-[0_8px_30px_rgba(6,182,212,0.1)] group flex flex-col"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-cyan-500/10 group-hover:border-cyan-500/30 transition-colors">
                        <Server className="w-5 h-5 text-gray-400 group-hover:text-cyan-400" />
                      </div>
                      <button className="text-gray-600 hover:text-white p-1" onClick={(e) => e.stopPropagation()}>
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <h3 className="text-lg font-bold text-white mb-1 group-hover:text-cyan-400 transition-colors">{p.appName}</h3>
                    <p className="text-xs text-gray-500 font-mono mb-6 truncate">{p.projectId}</p>
                    
                    <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-400" />
                        <span className="text-xs text-gray-400">Active</span>
                      </div>
                      <span className="text-xs text-gray-600 font-medium group-hover:text-cyan-400 flex items-center gap-1">
                        View <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )
        )}
      </main>
    </div>
  );
}
