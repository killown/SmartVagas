import React, { useState, useEffect } from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid 
} from "recharts";
import { 
  TrendingUp, 
  Database, 
  Trash2, 
  CheckCircle, 
  Zap, 
  Filter, 
  Search, 
  ExternalLink,
  ChevronRight,
  Briefcase
} from "lucide-react";
import { JobItem, DatasetType } from "../types";

interface TrendsDashboardProps {
  datasetType: DatasetType;
  metadata: {
    last_run_timestamp: string;
    total_records_processed: number;
    duplicates_removed: number;
    nulls_imputed: number;
    db_indexes_created: string[];
    current_state: string;
  };
}

export const TrendsDashboard: React.FC<TrendsDashboardProps> = ({
  datasetType,
  metadata,
}) => {
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [selectedTech, setSelectedTech] = useState<string>("Todas");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [showSwagger, setShowSwagger] = useState<boolean>(false);
  const [swaggerResponse, setSwaggerResponse] = useState<any>(null);
  const [swaggerLoading, setSwaggerLoading] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 8;

  // Reset page to 1 when search filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedTech]);

  // Fetch jobs from simulated MongoDB via FastAPI endpoint
  useEffect(() => {
    async function fetchJobs() {
      setLoading(true);
      try {
        const queryParam = selectedTech !== "Todas" ? `?tech=${selectedTech}` : "";
        const url = `/api/v1/jobs/search${queryParam}`;
        const res = await fetch(url);
        const json = await res.json();
        setJobs(json);
      } catch (err) {
        console.error("Falha ao buscar vagas no MongoDB via FastAPI:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchJobs();
  }, [selectedTech, metadata.last_run_timestamp]);

  // Dynamically calculate technology frequencies for current jobs
  const technologies = ["Python", "Spark", "Airflow", "MongoDB", "FastAPI", "SQL", "Docker", "AWS"];
  
  const techFrequency = technologies.map((tech) => {
    // Counts how many active jobs contain this specific tag
    const count = jobs.filter((job) => 
      job.tags_extracted.some(t => t.toLowerCase() === tech.toLowerCase())
    ).length;
    return { name: tech, count };
  }).sort((a, b) => b.count - a.count);

  // Local client-side search filter
  const filteredJobs = jobs.filter((job) =>
    job.job_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredJobs.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedJobs = filteredJobs.slice(startIndex, startIndex + itemsPerPage);

  // Trigger FastAPI simulated Swagger query display
  const handleTrySwagger = async () => {
    setSwaggerLoading(true);
    try {
      const queryParam = selectedTech !== "Todas" ? `?tech=${selectedTech}` : "";
      const url = `/api/v1/jobs/search${queryParam}`;
      const res = await fetch(url);
      const json = await res.json();
      setSwaggerResponse(json);
    } catch (err: any) {
      setSwaggerResponse({ error: "Failed to connect to FastAPI", details: err.message });
    } finally {
      setSwaggerLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Metric Cards Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Processed */}
        <div className="bg-white border border-gray-200 p-4 rounded-xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider block">Vagas Analisadas (Bronze)</span>
            <span className="text-xl font-bold font-sans text-gray-900">{metadata.total_records_processed.toLocaleString()}</span>
          </div>
          <div className="p-2.5 bg-blue-50 rounded-lg border border-blue-100 text-[#0a66c2]">
            <Database className="w-5 h-5" />
          </div>
        </div>

        {/* Duplicates Cleared */}
        <div className="bg-white border border-gray-200 p-4 rounded-xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider block">Deduplicações no Lake</span>
            <span className="text-xl font-bold font-sans text-emerald-600">-{metadata.duplicates_removed.toLocaleString()}</span>
          </div>
          <div className="p-2.5 bg-emerald-50 rounded-lg border border-emerald-100 text-emerald-600">
            <Trash2 className="w-5 h-5" />
          </div>
        </div>

        {/* Null Values Imputed */}
        <div className="bg-white border border-gray-200 p-4 rounded-xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider block">Salários Estimados (NLP)</span>
            <span className="text-xl font-bold font-sans text-amber-600">{metadata.nulls_imputed.toLocaleString()}</span>
          </div>
          <div className="p-2.5 bg-amber-50 rounded-lg border border-amber-100 text-amber-600">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        {/* API Latency */}
        <div className="bg-white border border-gray-200 p-4 rounded-xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider block">Tempo de Resposta FastAPI</span>
            <span className="text-xl font-bold font-sans text-[#0a66c2]">3.8 ms</span>
          </div>
          <div className="p-2.5 bg-blue-50 rounded-lg border border-blue-100 text-[#0a66c2]">
            <Zap className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Grid: Visual Chart & Swagger Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Analytical Dashboard (Chart + Filters) */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 md:p-6 shadow-sm lg:col-span-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#0a66c2]" />
                <h4 className="text-base font-bold font-sans text-gray-900">
                  {datasetType === "data_engineering" ? "Ferramentas Requisitadas em Engenharia de Dados" : datasetType === "data_science" ? "Tecnologias mais Demandadas em Data Science" : datasetType === "cloud_infrastructure" ? "Ferramentas em Alta para Infraestrutura de Nuvem" : "Estágios em TI: Tecnologias mais Requisitadas"}
                </h4>
              </div>

              {/* Dynamic Filter */}
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  value={selectedTech}
                  onChange={(e) => setSelectedTech(e.target.value)}
                  className="bg-white border border-gray-200 hover:border-gray-300 px-3 py-1.5 rounded-lg text-xs text-gray-700 font-sans cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#0a66c2] transition-all"
                >
                  <option value="Todas">Todas as Tecnologias</option>
                  {technologies.map((tech) => (
                    <option key={tech} value={tech}>
                      {tech}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Recharts Graphical Display */}
            {loading ? (
              <div className="h-64 flex flex-col items-center justify-center bg-gray-50/50 rounded-xl border border-gray-150">
                <div className="w-8 h-8 rounded-full border-2 border-blue-600/30 border-t-[#0a66c2] animate-spin mb-3" />
                <p className="text-xs text-gray-500 font-mono">Buscando documentos no Banco de Dados Principal...</p>
              </div>
            ) : jobs.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center bg-gray-50/50 rounded-xl border border-gray-150 text-gray-500 text-xs font-sans">
                Nenhuma vaga encontrada com o filtro atual. Execute o pipeline para popular o banco.
              </div>
            ) : (
              <div className="h-64 bg-gray-50/30 p-2 rounded-xl border border-gray-150">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={techFrequency} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fill: "#64748b", fontSize: 10 }} 
                    />
                    <YAxis tick={{ fill: "#64748b", fontSize: 10 }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px" }}
                      labelStyle={{ color: "#1e293b", fontWeight: "bold", fontSize: "11px" }}
                      itemStyle={{ color: "#0a66c2", fontSize: "11px" }}
                    />
                    <Bar 
                      dataKey="count" 
                      name="Frequência de Vagas" 
                      fill="#0a66c2" 
                      radius={[4, 4, 0, 0]} 
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="text-[10px] text-gray-500 font-mono mt-4 pt-3 border-t border-gray-150 flex justify-between items-center">
            <span>Última Varredura: {metadata.last_run_timestamp}</span>
            <span className="text-emerald-600 flex items-center gap-1 font-semibold">
              <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full inline-block animate-pulse" />
              Conectado ao Banco de Dados Principal
            </span>
          </div>
        </div>

        {/* Right Column: Interactive FastAPI Swagger Simulator */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 md:p-6 shadow-sm lg:col-span-4 flex flex-col h-[385px]">
          <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-200">
            <h5 className="text-xs font-bold font-mono text-gray-600 uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
              Vitrine: FastAPI Swagger
            </h5>
            <button
              onClick={() => setShowSwagger(!showSwagger)}
              className="text-[10px] text-[#0a66c2] hover:underline flex items-center gap-1 font-sans cursor-pointer bg-transparent border-none"
            >
              {showSwagger ? "Ver Métricas" : "Ver JSON Bruto"}
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          <p className="text-xs text-gray-500 font-sans leading-relaxed mb-4">
            Em produção, o Frontend lê o banco de dados de vagas através de rotas assíncronas do FastAPI. Teste o endpoint de busca abaixo:
          </p>

          <div className="flex-1 bg-slate-950 rounded-xl border border-slate-800 p-4 flex flex-col justify-between overflow-hidden">
            <div className="space-y-3 overflow-y-auto max-h-[190px] pr-1">
              <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                <span className="bg-emerald-950 text-emerald-400 border border-emerald-900 font-mono text-[10px] px-2 py-0.5 rounded font-bold">
                  GET
                </span>
                <span className="font-mono text-[11px] text-slate-300 truncate">
                  /api/v1/jobs/search
                </span>
              </div>

              {selectedTech !== "Todas" && (
                <div className="text-[10px] font-mono text-slate-500 flex justify-between bg-slate-900/40 p-1.5 rounded border border-slate-850">
                  <span>Query Parameter:</span>
                  <span className="text-cyan-400">tech = "{selectedTech}"</span>
                </div>
              )}

              {swaggerResponse && (
                <div className="bg-slate-900 border border-slate-850 rounded-lg p-2.5 font-mono text-[10px] text-emerald-400 overflow-x-auto">
                  <div className="text-slate-500 text-[9px] mb-1 uppercase tracking-wider font-sans font-semibold">Response Body (JSON Document)</div>
                  <pre className="max-h-[100px] overflow-y-auto whitespace-pre">
                    {JSON.stringify(swaggerResponse, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <button
              onClick={handleTrySwagger}
              disabled={swaggerLoading}
              className="w-full bg-[#0a66c2] hover:bg-[#004182] text-white font-bold font-sans uppercase tracking-wider text-xs py-2 rounded-lg mt-3 transition-all cursor-pointer flex items-center justify-center gap-1.5 border border-blue-600 active:scale-95 disabled:opacity-50"
            >
              {swaggerLoading ? (
                <>
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Buscando...
                </>
              ) : (
                <>
                  <ExternalLink className="w-3.5 h-3.5" />
                  Testar Endpoint (Try Out)
                </>
              )}
            </button>
          </div>
        </div>

      </div>

      {/* Database Trends Table */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 md:p-6 shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <div>
            <h4 className="text-base font-bold font-sans text-gray-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#0a66c2]" />
              Banco de Dados Analítico: vagas_processadas
            </h4>
            <p className="text-xs text-gray-500 font-sans">Registros consolidados resultantes do processamento textual do PySpark.</p>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar por cargo, empresa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-white border border-gray-200 hover:border-gray-300 rounded-lg pl-9 pr-4 py-2 text-xs text-gray-800 font-sans focus:outline-none focus:ring-1 focus:ring-[#0a66c2] w-full sm:w-60 transition-all"
            />
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs font-sans text-gray-700">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-mono uppercase tracking-wider text-[10px]">
                <th className="p-3.5 font-semibold text-center w-16">ID</th>
                <th className="p-3.5 font-semibold">Título do Cargo</th>
                <th className="p-3.5 font-semibold">Empresa</th>
                <th className="p-3.5 font-semibold">Localização</th>
                <th className="p-3.5 font-semibold text-right">Média Salarial</th>
                <th className="p-3.5 font-semibold text-right">Glassdoor Rating</th>
                <th className="p-3.5 font-semibold text-right">HTML / Descrição Limpa</th>
                <th className="p-3.5 font-semibold">Tecnologias Extraídas pelo Spark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-150">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-gray-400">
                    Nenhuma vaga encontrada para a busca atual. Ative a execução do pipeline de dados para carregar novas oportunidades.
                  </td>
                </tr>
              ) : (
                paginatedJobs.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-3.5 text-center font-bold font-mono text-[#0a66c2] bg-blue-50/20">
                      {item.id.toUpperCase()}
                    </td>
                    <td className="p-3.5 font-semibold text-gray-900">
                      {item.job_title}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-1 rounded-md bg-gray-50 border border-gray-200 text-gray-700 text-[10px] font-semibold">
                        {item.company}
                      </span>
                    </td>
                    <td className="p-3.5 text-gray-500">
                      {item.location}
                    </td>
                    <td className="p-3.5 text-right font-mono text-emerald-600 font-semibold">
                      {item.salary_estimate}
                    </td>
                    <td className="p-3.5 text-right font-semibold text-amber-600 font-mono">
                      ★ {item.rating.toFixed(1)}
                    </td>
                    <td className="p-3.5 text-right font-mono text-gray-400 text-[10px]">
                      {item.original_html_size_kb.toFixed(1)} KB / {item.cleansed_text_length} chars
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap gap-1">
                        {item.tags_extracted.map((tag) => (
                          <span 
                            key={tag} 
                            className="px-1.5 py-0.5 bg-blue-50 border border-blue-100 text-[10px] text-[#004182] rounded font-mono font-medium"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {filteredJobs.length > 0 && totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 mt-4 border-t border-gray-150">
            <span className="text-xs text-gray-500 font-sans">
              Exibindo <span className="font-semibold text-gray-800">{startIndex + 1}</span> a{" "}
              <span className="font-semibold text-gray-800">
                {Math.min(startIndex + itemsPerPage, filteredJobs.length)}
              </span>{" "}
              de <span className="font-semibold text-gray-800">{filteredJobs.length}</span> vagas
            </span>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 rounded bg-white hover:bg-gray-50 border border-gray-200 text-xs text-gray-600 font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Anterior
              </button>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded text-xs font-semibold transition-all ${
                    currentPage === page
                      ? "bg-[#0a66c2] text-white"
                      : "bg-white hover:bg-gray-50 border border-gray-200 text-gray-600 cursor-pointer"
                  }`}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 rounded bg-white hover:bg-gray-50 border border-gray-200 text-xs text-gray-600 font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Próximo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
