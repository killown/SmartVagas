import React, { useState } from "react";
import { Copy, Check, Terminal, FileText, Settings, BookOpen } from "lucide-react";
import { DOCKER_COMPOSE_TEMPLATE, GITHUB_README_BOILERPLATE } from "../data/pipelineData";

interface CodeViewerProps {
  filename: string;
  code: string;
  language: string;
}

export const CodeViewer: React.FC<CodeViewerProps> = ({ filename, code, language }) => {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"step" | "docker" | "readme">("step");

  const handleCopy = () => {
    const textToCopy = 
      activeTab === "step" ? code : 
      activeTab === "docker" ? DOCKER_COMPOSE_TEMPLATE : 
      GITHUB_README_BOILERPLATE;

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const currentCode = 
    activeTab === "step" ? code : 
    activeTab === "docker" ? DOCKER_COMPOSE_TEMPLATE : 
    GITHUB_README_BOILERPLATE;

  const currentFilename = 
    activeTab === "step" ? filename : 
    activeTab === "docker" ? "docker-compose.yml" : 
    "README.md";

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm flex flex-col h-[520px]">
      {/* File Tabs Bar */}
      <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex gap-2">
          {/* Main Step Code Tab */}
          <button
            onClick={() => setActiveTab("step")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
              activeTab === "step"
                ? "bg-white text-[#0a66c2] border border-gray-200 shadow-sm font-semibold"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            {filename}
          </button>

          {/* Docker Compose Tab */}
          <button
            onClick={() => setActiveTab("docker")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
              activeTab === "docker"
                ? "bg-white text-[#0a66c2] border border-gray-200 shadow-sm font-semibold"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            docker-compose.yml
          </button>

          {/* GitHub README Tab */}
          <button
            onClick={() => setActiveTab("readme")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
              activeTab === "readme"
                ? "bg-white text-[#0a66c2] border border-gray-200 shadow-sm font-semibold"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            README.md
          </button>
        </div>

        {/* Copy Button */}
        <button
          onClick={handleCopy}
          className={`flex items-center gap-1.5 text-xs font-sans px-3 py-1.5 rounded-lg cursor-pointer active:scale-95 transition-all shadow-sm ${
            copied
              ? "bg-emerald-50 border border-emerald-200 text-emerald-700"
              : "bg-[#0a66c2] hover:bg-[#004182] text-white border border-[#0a66c2]"
          }`}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-semibold">Copiado!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-white" />
              <span>Copiar Arquivo</span>
            </>
          )}
        </button>
      </div>

      {/* Terminal Title Bar */}
      <div className="bg-slate-900 px-5 py-2.5 border-b border-slate-950 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-500/80 block" />
            <span className="w-3 h-3 rounded-full bg-amber-500/80 block" />
            <span className="w-3 h-3 rounded-full bg-emerald-500/80 block" />
          </div>
          <span className="text-xs font-mono text-slate-400 ml-2">dev-environment-console</span>
        </div>
        <div className="text-[10px] font-mono text-slate-400 uppercase tracking-widest bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
          {language === "python" ? "python 3.10" : language === "json" ? "json" : "yaml"}
        </div>
      </div>

      {/* Code Editor Body */}
      <div className="flex-1 p-5 overflow-auto font-mono text-xs text-slate-300 leading-relaxed bg-slate-950/90 select-text">
        <pre className="whitespace-pre-wrap font-mono relative tab-size-4">
          <code>
            {currentCode}
          </code>
        </pre>
      </div>

      {/* Code Footer / Hint */}
      <div className="bg-gray-50 border-t border-gray-200 px-5 py-3 text-[11px] text-gray-500 font-sans shrink-0 flex justify-between items-center">
        <span>💡 Utilize esse código para implantar e executar a infraestrutura de dados localmente.</span>
        <span className="text-[#0a66c2] font-semibold">Código Pronto para Produção</span>
      </div>
    </div>
  );
};
