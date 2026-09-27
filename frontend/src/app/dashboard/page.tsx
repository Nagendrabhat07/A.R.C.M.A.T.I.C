'use client';

import { useAuth, UserButton } from "@clerk/nextjs";
import { useState, useEffect } from "react";

type Project = {
  projectId: string;
  apiKey: string;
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
  const fetchProjects = async () => {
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
        setProjects(data.projects);
        if (data.projects.length > 0 && !activeProject) {
          setActiveProject(data.projects[0]);
        }
      }
    } catch (err) {
      console.error("Failed to fetch projects", err);
    }
  };

  useEffect(() => {
    fetchProjects();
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
        setNewAppName("");
        await fetchProjects();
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
  const copyToClipboard = (text: string, field: "projectId" | "apiKey") => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    });
  };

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
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <span className="font-bold text-gray-600">API Key:</span>
                      <span className="ml-2 break-all">{activeProject.apiKey}</span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(activeProject.apiKey, "apiKey")}
                      className="shrink-0 text-xs bg-white border border-gray-300 px-2 py-1 rounded hover:bg-gray-50"
                    >
                      {copiedField === "apiKey" ? "✓ Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              </div>

              {/* SDK Integration Guide */}
              <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 text-black">
                <h3 className="text-lg font-semibold mb-1">SDK Integration</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Use your credentials to connect your application to the Arcmatic gateway.
                </p>

                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                      1. Install the SDK
                    </p>
                    <div className="bg-gray-950 text-green-400 font-mono text-sm p-3 rounded-md">
                      pip install arcmatic
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                      2. Initialize in your application
                    </p>
                    <div className="bg-gray-950 text-green-400 font-mono text-sm p-3 rounded-md whitespace-pre">
{`from arcmatic import ArcmaticSDK

sdk = ArcmaticSDK(
    project_id="${activeProject.projectId}",
    api_key="${activeProject.apiKey}"
)
sdk.start()`}
                    </div>
                  </div>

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
