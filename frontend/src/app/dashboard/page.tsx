'use client';

import { useAuth, UserButton } from "@clerk/nextjs";
import { useState, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";

type Project = {
  projectId: string;
  apiKey: string;
  appName: string;
  createdAt: string;
};

type ThreatAlert = {
  app_id: string;
  attack_type: string;
  timestamp: string;
};

export default function Dashboard() {
  const { getToken } = useAuth();
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [newAppName, setNewAppName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  
  // Threat Alert State
  const [alerts, setAlerts] = useState<ThreatAlert[]>([]);
  const socketRef = useRef<Socket | null>(null);

  // Fetch Projects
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
  }, []);

  // Generate Project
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

  // Socket.IO Connection Logic
  useEffect(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
    
    setAlerts([]);

    if (activeProject) {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
      socketRef.current = io(API_URL, {
        path: "/v1/stream",
        auth: {
          isDashboardMonitor: true,
          projectId: activeProject.projectId   // backend reads auth.projectId
        }
      });

      socketRef.current.on("threat_alert", (data: ThreatAlert) => {
        if (data.app_id === activeProject.projectId) {
          setAlerts(prev => [data, ...prev].slice(0, 50));
        }
      });
    }

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [activeProject]);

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
              className="bg-black text-white px-3 py-2 rounded text-sm hover:bg-gray-800"
            >
              Add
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
                  className={`w-full text-left p-3 rounded-md transition-colors ${activeProject?.projectId === p.projectId ? 'bg-black text-white' : 'bg-gray-50 text-black hover:bg-gray-100'}`}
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
            <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 h-full text-black">
              
              <h2 className="text-2xl font-bold mb-6">{activeProject.appName}</h2>
              
              <div className="mb-8">
                <h3 className="text-lg font-semibold mb-2">API Credentials</h3>
                <div className="p-4 bg-gray-100 rounded border border-gray-300 font-mono text-sm break-all">
                  <p className="mb-2"><strong>Project ID:</strong> {activeProject.projectId}</p>
                  <p><strong>API Key:</strong> {activeProject.apiKey}</p>
                </div>
              </div>

              {/* UPGRADED Live Threat Terminal */}
              <div className="mt-10 pt-8 border-t border-gray-200">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                  </span>
                  Live Threat Monitor
                </h3>
                
                <div className="bg-gray-950 text-green-400 font-mono text-sm p-4 rounded-md h-64 overflow-y-auto border border-gray-800 shadow-inner flex flex-col">
                  {alerts.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-gray-500">
                      Listening for active threats on {activeProject.projectId}...
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {alerts.map((alert, i) => (
                        <div key={i} className="border-b border-gray-800 pb-2">
                          <span className="text-gray-500">
                            [{new Date(alert.timestamp || Date.now()).toLocaleTimeString()}]
                          </span>{" "}
                          <span className="text-red-500 font-bold">🚨 BLOCKED:</span>{" "}
                          <span className="text-white">Attack Vector - {alert.attack_type}</span>
                        </div>
                      ))}
                    </div>
                  )}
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
