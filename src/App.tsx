import React, { useState, useEffect } from "react";
import { 
  Database, 
  Layers, 
  Terminal, 
  LayoutDashboard, 
  Sparkles, 
  Calendar, 
  Zap, 
  Server, 
  Radio, 
  Code2, 
  Clock, 
  CheckCircle,
  HelpCircle,
  TrendingUp
} from "lucide-react";
import { PIPELINE_STEPS } from "./data/pipelineData";
import { PipelineCanvas } from "./components/PipelineCanvas";
import { CodeViewer } from "./components/CodeViewer";
import { DataLab } from "./components/DataLab";
import { TrendsDashboard } from "./components/TrendsDashboard";
import { JobAnalystGemini } from "./components/JobAnalystGemini";
import { DatasetType, PipelineStep } from "./types";

export default function App() {
  const [activeTab, setActiveTab] = useState<"architecture" | "dashboard" | "recruiter">("dashboard");
  const [selectedStepId, setSelectedStepId] = useState<string>("source");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(-1);
  const [datasetType, setDatasetType] = useState<DatasetType>("data_engineering");
  
  // Pipeline process metadata state synced from database
  const [metadata, setMetadata] = useState({
    last_run_timestamp: "2026-07-08 04:00:00 (Scheduled by Airflow DAG)",
    total_records_processed: 12480,
    duplicates_removed: 820,
    nulls_imputed: 340,
    db_indexes_created: ["idx_tags_extracted", "idx_company", "text_job_title"],
    current_state: "idle",
  });

  // Pull initial pipeline status on load
  useEffect(() => {
    async function checkStatus() {
      try {
        const res = await fetch("/api/v1/pipeline/status");
        if (res.ok) {
          const json = await res.json();
          setMetadata(json.metadata);
        }
      } catch (err) {
        console.warn("Could not sync with pipeline database initially:", err);
      }
    }
    checkStatus();
  }, []);

  // Simulates and executes the pipeline batch processing flow
  const handleRunPipeline = async (
    type: DatasetType,
    onStepChange: (index: number) => void,
    onLog: (log: string) => void,
    onFinished: () => void
  ) => {
    if (isRunning) return;
    setIsRunning(true);
    setDatasetType(type);
    setSelectedStepId("source");

    // Phase 1: Ingesting Data (Step index 0)
    onStepChange(0);
    setActiveStepIndex(0);
    setSelectedStepId("source");
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Phase 2: Airflow scheduler task logging (Step index 1)
    onStepChange(1);
    setActiveStepIndex(1);
    setSelectedStepId("airflow");
    onLog("[Airflow] Validando dependências upstream...");
    onLog("[Airflow] Iniciando tarefa 'raw_ingestion_bronze' com sucesso.");
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Phase 3: PySpark cleansing (Step index 2)
    onStepChange(2);
    setActiveStepIndex(2);
    setSelectedStepId("pyspark");
    onLog("[Airflow] Ingestão concluída. Disparando 'pyspark_cleanse_job' no cluster Spark.");
    onLog("[Spark-Master] Task 0 submetida ao executor remoto (Worker Node 1).");
    onLog("[PySpark] Lendo arquivos S3/Lake JSON brutos da Zona Bronze...");
    await new Promise((resolve) => setTimeout(resolve, 2500));

    // Phase 4: Spark processing detailed logs (Step index 3)
    onStepChange(3);
    setActiveStepIndex(3);
    onLog("[PySpark] DataFrame carregado: 12,480 registros.");
    onLog("[PySpark] Executando deduplicação via Window partitionBy('job_title', 'company').orderBy('last_updated' DESC).");
    onLog("[PySpark] Deduplicação finalizada: 820 vagas redundantes/duplicadas purgadas.");
    onLog("[PySpark] Higienizando HTML e extraindo tags fundamentais com Expressões Regulares (RegEx).");
    onLog("[PySpark] Imputando médias salariais estatísticas baseadas em cargo e localização.");
    await new Promise((resolve) => setTimeout(resolve, 2500));

    // Phase 5: MongoDB write (Step index 4)
    onStepChange(4);
    setActiveStepIndex(4);
    setSelectedStepId("mongodb");
    onLog("[PySpark] Gravando documentos NoSQL desnormalizados no MongoDB Local...");
    onLog("[MongoDB] Conexão ativa com o banco. Executando inserção atômica bulkWrite() na Zona Gold.");
    onLog("[MongoDB] Coleção 'vagas_processadas' atualizada. Índices idx_tags_extracted recriados.");
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Phase 6: FastAPI serve (Step index 5)
    onStepChange(5);
    setActiveStepIndex(5);
    setSelectedStepId("fastapi");
    onLog("[Airflow] Sinalizando FastAPI para atualização assíncrona do cache.");
    onLog("[FastAPI] Conexão pool reavaliada com o MongoDB Atlas.");
    onLog("[FastAPI] Cache HTTP limpo e atualizado em 4.5ms.");

    // POST call to server to persist simulated data changes
    try {
      const res = await fetch("/api/v1/pipeline/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ datasetType: type })
      });
      if (res.ok) {
        // Sync database state
        const statusRes = await fetch("/api/v1/pipeline/status");
        if (statusRes.ok) {
          const statusJson = await statusRes.json();
          setMetadata(statusJson.metadata);
        }
      }
    } catch (err) {
      console.error("Falha ao salvar dados processados no servidor:", err);
    }

    await new Promise((resolve) => setTimeout(resolve, 1500));

    // Final finish state
    setIsRunning(false);
    setActiveStepIndex(-1);
    setSelectedStepId("frontend");
    onFinished();
  };

  const handleResetPipeline = async () => {
    setIsRunning(false);
    setActiveStepIndex(-1);
    setSelectedStepId("source");
    try {
      const res = await fetch("/api/v1/pipeline/reset", { method: "POST" });
      if (res.ok) {
        const statusRes = await fetch("/api/v1/pipeline/status");
        if (statusRes.ok) {
          const statusJson = await statusRes.json();
          setMetadata(statusJson.metadata);
        }
      }
    } catch (err) {
      console.error("Falha ao resetar banco do pipeline:", err);
    }
  };

  const selectedStep = PIPELINE_STEPS.find((s) => s.id === selectedStepId) || PIPELINE_STEPS[0];

  return (
    <div className="min-h-screen bg-[#f4f2ee] text-gray-800 flex flex-col font-sans select-none antialiased">
      
      {/* Primary Tech-Industry Navigation Bar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 px-6 py-4 shrink-0 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Logo & Sub-Brand */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#0a66c2] rounded-xl shadow-sm text-white flex items-center justify-center">
              <Code2 className="w-6 h-6 text-white font-bold" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold font-sans tracking-tight text-gray-900">SmartVagas</h1>
                <span className="text-[10px] font-mono px-2 py-0.5 bg-blue-50 border border-blue-200 text-[#0a66c2] rounded-full font-semibold">
                  Enterprise Ready
                </span>
              </div>
              <p className="text-[11px] text-gray-500 font-sans mt-0.5">
                Arquitetura de Medalhão para Engenharia de Dados de Alta Performance
              </p>
            </div>
          </div>

          {/* Connected Tech Stack Tags */}
          <div className="hidden lg:flex items-center gap-2 text-[10px] font-mono text-gray-500">
            <span className="bg-gray-50 px-2 py-1 rounded border border-gray-200">Apache Airflow</span>
            <span className="text-gray-300">➔</span>
            <span className="bg-gray-50 px-2 py-1 rounded border border-gray-200 text-blue-600">PySpark</span>
            <span className="text-gray-300">➔</span>
            <span className="bg-gray-50 px-2 py-1 rounded border border-gray-200 text-emerald-600 font-semibold">Production DB</span>
            <span className="text-gray-300">➔</span>
            <span className="bg-gray-50 px-2 py-1 rounded border border-gray-200 text-teal-600">FastAPI</span>
            <span className="text-gray-300">➔</span>
            <span className="bg-gray-50 px-2 py-1 rounded border border-gray-200 text-indigo-600">React</span>
          </div>

          {/* Quick Info Block (Clock & Health check) */}
          <div className="flex items-center gap-4 self-end md:self-auto">
            <div className="flex items-center gap-1.5 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-600 font-mono">
              <Clock className="w-3.5 h-3.5 text-gray-400" />
              <span>UTC -03:00</span>
            </div>
            <div className="flex items-center gap-1.5 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200 text-xs text-emerald-600 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Cluster</span>
            </div>
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 space-y-6">
        
        {/* Core Segment Tabs Control */}
        <div className="bg-white p-1.5 rounded-xl border border-gray-200 flex w-full md:w-max shadow-sm">
          
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "dashboard"
                ? "bg-[#0a66c2] text-white shadow-sm"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            1. Dashboard de Vagas
          </button>

          <button
            onClick={() => setActiveTab("recruiter")}
            className={`flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "recruiter"
                ? "bg-[#0a66c2] text-white shadow-sm"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            2. Análise de Vagas (Gemini IA)
          </button>

          <button
            onClick={() => setActiveTab("architecture")}
            className={`flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "architecture"
                ? "bg-[#0a66c2] text-white shadow-sm"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            }`}
          >
            <Layers className="w-4 h-4" />
            3. Pipeline & Código
          </button>

        </div>

        {/* Dynamic Workspace Panel Rendering */}
        <div className="space-y-6">
          {activeTab === "architecture" && (
            <div className="space-y-6">
              {/* Node diagram representing pipeline state */}
              <PipelineCanvas
                steps={PIPELINE_STEPS}
                selectedStepId={selectedStepId}
                onSelectStep={(stepId) => setSelectedStepId(stepId)}
                isRunning={isRunning}
                activeStepIndex={activeStepIndex}
              />

              {/* Data Lab and Code Terminal Split View */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <DataLab
                  onRunPipeline={handleRunPipeline}
                  onResetPipeline={handleResetPipeline}
                  isRunning={isRunning}
                  status={metadata}
                />

                <CodeViewer
                  filename={selectedStep.codeFilename}
                  code={selectedStep.codeTemplate}
                  language={selectedStep.codeLanguage}
                />
              </div>
            </div>
          )}

          {activeTab === "dashboard" && (
            <TrendsDashboard
              datasetType={datasetType}
              metadata={metadata}
            />
          )}

          {activeTab === "recruiter" && (
            <JobAnalystGemini lastRunTimestamp={metadata.last_run_timestamp} />
          )}
        </div>

      </main>

      {/* Enterprise Operational Footer */}
      <footer className="bg-white border-t border-gray-200 py-6 px-6 mt-12 shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs font-sans text-gray-500">
          <div>
            <span className="font-semibold text-gray-800 block mb-0.5">
              SmartVagas - Sistema Integrado de Observabilidade e Inteligência de Vagas
            </span>
            <span>Idealizado e otimizado para o monitoramento contínuo e análise analítica em tempo real de vagas de tecnologia.</span>
          </div>
          <div className="flex gap-4 font-mono text-[11px] text-gray-500">
            <span>Airflow Orchestrator 2.7</span>
            <span>•</span>
            <span>PySpark Core 3.1</span>
            <span>•</span>
            <span>FastAPI ASGI 1.0</span>
            <span>•</span>
            <span>Production Database Ready</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
