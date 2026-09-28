'use client';

import { useAuth, UserButton } from "@clerk/nextjs";
import { useState, useEffect } from "react";

// apiKey is OPTIONAL — GET /api/v1/projects never returns it.
// It is only present when a project was JUST created in the current session.
type Project = {
  projectId: string;
  apiKey?: string;        // raw arc_live_... key, only available at creation time
  appName: string;
  createdAt: string;
};

export default function Dashboard() {
  const { getToken } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [newAppName, setNewAppName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [copiedField, setCopiedField] = useState<"projectId" | "apiKey" | null>(null);

  // -------------------------------------------------------
  // Fetch Projects
  // -------------------------------------------------------
  // Returns the fetched list so callers can merge in-memory API keys.
  const fetchProjects = async (): Promise<Project[]> => {
    try {
      const token = await getToken();
      const API_URL = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${API_URL}/api/v1/projects`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        // data.projects do NOT contain apiKey — bcrypt hash is never returned.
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
      if (fetched.length > 0) {
        setActiveProject(fetched[0]);
      }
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
      const API_URL = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${API_URL}/api/v1/projects/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ appName: newAppName })
      });

      if (res.ok) {
        // Backend returns: { message, projectId, apiKey }
        // The raw arc_live_ key is ONLY available here — never from GET.
        const data = await res.json();

        const createdName = newAppName;
        setNewAppName("");

        // Re-fetch the authoritative project list from the server
        const fetched = await fetchProjects();

        // Attach the raw API key to the matching project so it stays visible
        // during this session without persisting it beyond what the server returned.
        const merged: Project[] = fetched.map((p) =>
          p.projectId === data.projectId
            ? { ...p, apiKey: data.apiKey }
            : p
        );

        setProjects(merged);

        // Set the newly created project as the active/selected one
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

  // -------------------------------------------------------
  // Derived values for rendering
  // -------------------------------------------------------
  const hasApiKey = Boolean(activeProject?.apiKey);

  return (
    <div className="p-10 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-10">
        <h1 className="text-3xl font-bold">Arcmatic AppSec Console</h1>
        <UserButton />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* LEFT SIDEBAR: Projects */}
        <div className="col-span-1 bg-white p-6 rounded-lg shadow-sm border border-gray-200 text-black">
          <h2 className="text-xl font-semibold mb-4">Projects</h2>

          <form onSubmit={handleCreateProject} className="mb-6 flex gap-2">
            <input
              type="text"
              placeholder="New App Name"
              value={newAppName}
              onChange={(e) => setNewAppName(e.target.value)}
              className="border p-2 rounded flex-1 text-sm outline-none"
            />
            <button
              type="submit"
              disabled={isCreating}
              className="bg-black text-white px-3 py-2 rounded text-sm hover:bg-gray-800 disabled:opacity-50"
            >
              {isCreating ? "..." : "Add"}
            </button>
          </form>

          <div className="space-y-2">
            {projects.length === 0 ? (
              <p className="text-gray-500 text-sm">No projects yet.</p>
            ) : (
              projects.map(p => (
                <button
                  key={p.projectId}
                  onClick={() => setActiveProject(p)}
                  className={`w-full text-left p-3 rounded-md transition-colors ${
                    activeProject?.projectId === p.projectId
                      ? 'bg-black text-white'
                      : 'bg-gray-50 text-black hover:bg-gray-100'
                  }`}
                >
                  <div className="font-medium">{p.appName}</div>
                  <div className="text-xs opacity-70 truncate">{p.projectId}</div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Active Project Details */}
        <div className="col-span-1 md:col-span-2">
          {activeProject ? (
            <div className="space-y-6">
              {/* API Credentials */}
              <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 text-black">
                <h2 className="text-2xl font-bold mb-6">{activeProject.appName}</h2>

                <h3 className="text-lg font-semibold mb-3">API Credentials</h3>
                <div className="p-4 bg-gray-100 rounded border border-gray-300 font-mono text-sm space-y-3">
                  {/* Project ID */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <span className="font-bold text-gray-600">Project ID:</span>
                      <span className="ml-2 break-all">{activeProject.projectId}</span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(activeProject.projectId, "projectId")}
                      className="shrink-0 text-xs bg-white border border-gray-300 px-2 py-1 rounded hover:bg-gray-50"
                    >
                      {copiedField === "projectId" ? "✓ Copied" : "Copy"}
                    </button>
                  </div>

                  {/* API Key — only present if project was created in this session */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <span className="font-bold text-gray-600">API Key:</span>
                      {hasApiKey ? (
                        <span className="ml-2 break-all">{activeProject.apiKey}</span>
                      ) : (
                        <span className="ml-2 text-gray-400 italic">
                          API key only shown at creation time.
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => copyToClipboard(activeProject.apiKey, "apiKey")}
                      disabled={!hasApiKey}
                      className="shrink-0 text-xs bg-white border border-gray-300 px-2 py-1 rounded hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {copiedField === "apiKey" ? "✓ Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                {!hasApiKey && (
                  <p className="mt-3 text-xs text-gray-500">
                    ⚠️ The raw API key is only available immediately after project creation.
                    Create a new project to generate a new key.
                  </p>
                )}
              </div>

              {/* SDK Integration Guide — TypeScript / Node.js */}
              <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 text-black">
                <h3 className="text-lg font-semibold mb-1">SDK Integration</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Use your credentials to connect your application to the Arcmatic gateway.
                </p>

                <div className="space-y-4">
                  {/* Step 1: Install */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                      1. Install the SDK
                    </p>
                    <div className="bg-gray-950 text-green-400 font-mono text-sm p-3 rounded-md">
                      npm install @arcmatic/sdk
                    </div>
                  </div>

                  {/* Step 2: Initialize */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                      2. Initialize in your application
                    </p>
                    <div className="bg-gray-950 text-green-400 font-mono text-sm p-3 rounded-md whitespace-pre">
{`import { ArcmaticSDK } from "@arcmatic/sdk";

const sdk = new ArcmaticSDK({
    apiKey: "${hasApiKey ? activeProject.apiKey : "<API key shown at project creation>"}",
    projectId: "${activeProject.projectId}"
});

sdk.init(app);`}
                    </div>
                    {!hasApiKey && (
                      <p className="mt-2 text-xs text-gray-400">
                        Replace the placeholder with the <code>arc_live_...</code> key
                        that was shown when this project was created.
                      </p>
                    )}
                  </div>

                  {/* Step 3: Created date */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                      3. Project created
                    </p>
                    <p className="text-sm text-gray-500">
                      Created on {new Date(activeProject.createdAt).toLocaleDateString("en-US", {
                        year: "numeric", month: "long", day: "numeric"
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 flex items-center justify-center h-full text-gray-500">
              Select or create a project to view details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
