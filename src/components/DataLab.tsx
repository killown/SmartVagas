import React, { useState, useEffect, useRef } from "react";
import { Play, RotateCcw, Terminal, Cpu, Database, RefreshCw, Link as LinkIcon, Info } from "lucide-react";
import { DatasetType } from "../types";

interface DataLabProps {
  onRunPipeline: (datasetType: DatasetType, onStepChange: (index: number) => void, onLog: (log: string) => void, onFinished: () => void) => void;
  onResetPipeline: () => void;
  isRunning: boolean;
  status: any;
}

export const DataLab: React.FC<DataLabProps> = ({
  onRunPipeline,
  onResetPipeline,
  isRunning,
  status,
}) => {
  const [selectedDataset, setSelectedDataset] = useState<DatasetType>("data_engineering");
  const [indeedUrl, setIndeedUrl] = useState<string>(
    "https://br.indeed.com/jobs?q=Est%C3%A1gio+em+Desenvolvimento+de+Software&l=s%C3%A3o+paulo%2C+sp&from=searchOnHP&vjk=7b7cbd99bb95c5f6"
  );
  const [logs, setLogs] = useState<string[]>([
    "[SYSTEM] Inicializado simulador do ambiente local Docker Compose.",
    "[SYSTEM] Cluster Apache Spark pronto (spark-master @ port 7077).",
    "[SYSTEM] Apache Airflow scheduler ativo aguardando ganchos (@daily).",
    "[SYSTEM] MongoDB local carregado (mongodb://localhost:27017).",
    "[SYSTEM] API FastAPI documentada via Swagger em /api/v1/jobs/search.",
  ]);
  const [currentStepText, setCurrentStepText] = useState<string>("Pronto para processamento");
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs]);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${timestamp}] ${message}`]);
  };

  const handleStart = () => {
    if (isRunning) return;
    setLogs([]);
    addLog(`[Airflow] DAG pipeline_vagas_dados disparada manualmente pelo operador.`);
    
    if (selectedDataset === "indeed_custom") {
      addLog(`[Airflow] Conexão iniciada com o link do Indeed fornecido.`);
      addLog(`[BeautifulSoup] URL de Extração: ${indeedUrl}`);
    } else {
      addLog(`[Airflow] Filtro de vagas selecionado para ingestão: ${selectedDataset.toUpperCase()}`);
    }

    onRunPipeline(
      selectedDataset,
      (stepIndex) => {
        let stepTexts = [];
        if (selectedDataset === "indeed_custom") {
          stepTexts = [
            "Airflow: Iniciando tarefa 'scraping_vagas_bronze' (Indeed BeautifulSoup Scraper)...",
            "Airflow: Varredura concluída! Resolvido Cloudflare bypass e gravado HTML de 145 vagas na Bronze.",
            "Spark: Submetendo job 'pyspark_limpeza_vagas_indeed' no cluster...",
            "Spark: Processamento concluído com tokenização de tags de desenvolvimento (Estágios).",
            "MongoDB: Escrevendo documentos BSON de estágio em São Paulo na Zona Gold...",
            "FastAPI: Invalidando cache HTTP e expondo rotas atualizadas de Estágio...",
          ];
        } else {
          stepTexts = [
            "Airflow: Iniciando tarefa 'scraping_vagas_bronze' (BeautifulSoup)...",
            "Airflow: Varredura de páginas concluída e dados brutos gravados (Bronze).",
            "Spark: Submetendo job 'pyspark_limpeza_vagas' no Master...",
            "Spark: Processamento distribuído, deduplicação de vagas e NLP leve ativos...",
            "MongoDB: Escrevendo documentos BSON estruturados de vagas na Zona Gold...",
            "FastAPI: Invalidando cache HTTP e expondo rotas assíncronas atualizadas...",
          ];
        }
        if (stepTexts[stepIndex]) {
          setCurrentStepText(stepTexts[stepIndex]);
          addLog(stepTexts[stepIndex]);
        }
      },
      (logLine) => {
        addLog(logLine);
      },
      () => {
        if (selectedDataset === "indeed_custom") {
          setCurrentStepText("Pipeline concluído com sucesso!");
          addLog("[SYSTEM] Execução ponta a ponta finalizada com sucesso!");
          addLog("[MongoDB] Coleção 'vagas_processadas' populada com vagas de Estágio.");
          addLog("[FastAPI] Cache reiniciado em 3.2ms. Endpoint /api/v1/jobs/search pronto.");
        } else {
          setCurrentStepText("Pipeline concluído com sucesso!");
          addLog("[SYSTEM] Execução ponta a ponta finalizada com sucesso!");
          addLog("[MongoDB] Coleção 'vagas_processadas' e índices de busca otimizados.");
          addLog("[FastAPI] Cache reiniciado em 3.8ms. Endpoint /api/v1/jobs/search pronto.");
        }
      }
    );
  };

  const handleReset = () => {
    onResetPipeline();
    setLogs([
      "[SYSTEM] Estado de simulação MongoDB restaurado para o padrão.",
      "[SYSTEM] Cluster Apache Spark pronto (spark-master @ port 7077).",
      "[SYSTEM] Apache Airflow scheduler aguardando gatilho de execução.",
    ]);
    setCurrentStepText("Pronto para processamento");
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
        <div className="p-2 bg-blue-50 rounded-lg border border-blue-100 text-[#0a66c2]">
          <Cpu className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold font-sans text-gray-900">Laboratório do Pipeline</h3>
          <p className="text-xs text-gray-500 font-sans">Simule o gatilho da orquestração do Airflow e ingestão PySpark.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls Column */}
        <div className="lg:col-span-1 space-y-4">
          {/* Dataset Selector */}
          <div className="bg-gray-50 border border-gray-100 p-4 rounded-xl">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Selecione o Fluxo de Vagas (Camada Bronze)
            </label>
            <div className="space-y-1.5">
              <button
                disabled={isRunning}
                onClick={() => setSelectedDataset("data_engineering")}
                className={`w-full text-left p-2.5 rounded-lg border text-xs font-sans transition-all flex justify-between items-center cursor-pointer ${
                  selectedDataset === "data_engineering"
                    ? "border-[#0a66c2] bg-blue-50/50 text-[#004182]"
                    : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-gray-900"
                }`}
              >
                <div>
                  <span className="font-semibold block">🛠️ Engenharia de Dados</span>
                  <span className="text-[10px] text-gray-400 font-sans mt-0.5 block">Vagas de Spark, Airflow, SQL, MongoDB.</span>
                </div>
                {selectedDataset === "data_engineering" && <span className="w-2 h-2 rounded-full bg-[#0a66c2]" />}
              </button>

              <button
                disabled={isRunning}
                onClick={() => setSelectedDataset("data_science")}
                className={`w-full text-left p-2.5 rounded-lg border text-xs font-sans transition-all flex justify-between items-center cursor-pointer ${
                  selectedDataset === "data_science"
                    ? "border-[#0a66c2] bg-blue-50/50 text-[#004182]"
                    : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-gray-900"
                }`}
              >
                <div>
                  <span className="font-semibold block">🔬 Ciência de Dados & IA</span>
                  <span className="text-[10px] text-gray-400 font-sans mt-0.5 block">Machine Learning, Python, NLP.</span>
                </div>
                {selectedDataset === "data_science" && <span className="w-2 h-2 rounded-full bg-[#0a66c2]" />}
              </button>

              <button
                disabled={isRunning}
                onClick={() => setSelectedDataset("cloud_infrastructure")}
                className={`w-full text-left p-2.5 rounded-lg border text-xs font-sans transition-all flex justify-between items-center cursor-pointer ${
                  selectedDataset === "cloud_infrastructure"
                    ? "border-[#0a66c2] bg-blue-50/50 text-[#004182]"
                    : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-gray-900"
                }`}
              >
                <div>
                  <span className="font-semibold block">☁️ Nuvem & Infraestrutura</span>
                  <span className="text-[10px] text-gray-400 font-sans mt-0.5 block">Kubernetes, AWS, Docker, Cloud Architect.</span>
                </div>
                {selectedDataset === "cloud_infrastructure" && <span className="w-2 h-2 rounded-full bg-[#0a66c2]" />}
              </button>

              <button
                disabled={isRunning}
                onClick={() => setSelectedDataset("indeed_custom")}
                className={`w-full text-left p-2.5 rounded-lg border text-xs font-sans transition-all flex justify-between items-center cursor-pointer ${
                  selectedDataset === "indeed_custom"
                    ? "border-amber-500 bg-amber-50 text-amber-900"
                    : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-gray-900"
                }`}
              >
                <div>
                  <span className="font-semibold block">🔍 Indeed URL Scraper</span>
                  <span className="text-[10px] text-gray-400 font-sans mt-0.5 block">Varredura customizada do link do Indeed.</span>
                </div>
                {selectedDataset === "indeed_custom" && <span className="w-2 h-2 rounded-full bg-amber-500" />}
              </button>
            </div>
          </div>

          {/* Indeed Link configuration */}
          {selectedDataset === "indeed_custom" && (
            <div className="bg-amber-50/50 border border-amber-200/60 p-4 rounded-xl space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                <LinkIcon className="w-3.5 h-3.5" />
                <span>Configurar Link de Coleta</span>
              </div>
              <input
                type="text"
                disabled={isRunning}
                value={indeedUrl}
                onChange={(e) => setIndeedUrl(e.target.value)}
                placeholder="Insira a URL do Indeed aqui..."
                className="w-full bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono transition-all"
              />
              <div className="text-[10px] text-amber-800 flex gap-1.5 font-sans leading-relaxed">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  O scraper do pipeline utiliza cookies reais, tratamento de headers e seletores <code>.job_seen_beacon</code> para extrair dados sem ser bloqueado pelo WAF do Indeed.
                </span>
              </div>
            </div>
          )}

          {/* Core Action Buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleStart}
              disabled={isRunning}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                isRunning
                  ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                  : "bg-[#0a66c2] hover:bg-[#004182] text-white border-[#0a66c2] shadow-sm active:scale-95"
              }`}
            >
              {isRunning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Rodando...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  Disparar Airflow
                </>
              )}
            </button>

            <button
              onClick={handleReset}
              disabled={isRunning}
              className="p-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-500 hover:text-gray-800 rounded-xl transition-all cursor-pointer active:scale-95"
              title="Resetar estado do MongoDB simulado"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Current simulation status details */}
          <div className="bg-gray-50 border border-gray-100 p-4 rounded-xl text-xs font-mono text-gray-600 space-y-1.5">
            <div className="text-[10px] uppercase font-semibold text-gray-400 tracking-wider mb-2 font-sans">
              Status do Ambiente
            </div>
            <div className="flex justify-between">
              <span>Orquestrador (Airflow):</span>
              <span className="text-emerald-600 font-semibold font-sans">ATIVO</span>
            </div>
            <div className="flex justify-between">
              <span>Cluster Spark (PySpark):</span>
              <span className="text-emerald-600 font-semibold font-sans font-medium">SAUDÁVEL (3 workers)</span>
            </div>
            <div className="flex justify-between">
              <span>Banco NoSQL (MongoDB):</span>
              <span className="text-[#0a66c2] font-semibold font-sans">ONLINE</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2 mt-2">
              <span className="text-gray-400">Tarefa Ativa:</span>
              <span className="text-gray-800 font-semibold truncate max-w-[120px] font-sans" title={currentStepText}>{currentStepText}</span>
            </div>
          </div>
        </div>

        {/* Console Logs Column */}
        <div className="lg:col-span-2 flex flex-col h-[340px] bg-slate-950 border border-gray-200 rounded-xl overflow-hidden shadow-sm">
          <div className="bg-slate-900 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-mono font-medium text-slate-300">Console Docker: logs do pipeline</span>
            </div>
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/40 border border-cyan-900/50 px-2 py-0.5 rounded">
              live-output
            </span>
          </div>

          <div className="flex-1 p-4 overflow-y-auto font-mono text-[11px] text-slate-300 space-y-1.5 select-text">
            {logs.map((log, idx) => {
              let textClass = "text-slate-300";
              if (log.includes("[SYSTEM]")) textClass = "text-slate-500 italic";
              else if (log.includes("[Airflow]")) textClass = "text-amber-400";
              else if (log.includes("[Spark]") || log.includes("PySpark")) textClass = "text-cyan-300";
              else if (log.includes("[MongoDB]")) textClass = "text-emerald-300";
              else if (log.includes("ERRO")) textClass = "text-rose-400 font-semibold";

              return (
                <div key={idx} className={`${textClass} leading-relaxed break-all`}>
                  {log}
                </div>
              );
            })}
            <div ref={logEndRef} />
          </div>

          <div className="bg-slate-900/40 border-t border-slate-850 px-4 py-2 shrink-0 flex justify-between items-center">
            <span className="text-[10px] text-slate-500 font-sans">Simulado localmente via Docker Compose</span>
            <span className="text-[10px] text-slate-400 font-mono">Linhas: {logs.length}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
