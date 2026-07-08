import React, { useState, useEffect } from "react";
import { 
  Sparkles, 
  Copy, 
  Check, 
  Info, 
  Briefcase, 
  BookmarkCheck, 
  MapPin, 
  Coins, 
  Star, 
  FileText, 
  ChevronRight, 
  ShieldAlert,
  GraduationCap,
  Search
} from "lucide-react";
import { JobItem } from "../types";

interface JobAnalystGeminiProps {
  lastRunTimestamp: string;
}

export const JobAnalystGemini: React.FC<JobAnalystGeminiProps> = ({ lastRunTimestamp }) => {
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [selectedJob, setSelectedJob] = useState<JobItem | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [jobsLoading, setJobsLoading] = useState<boolean>(true);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [dropdownSearch, setDropdownSearch] = useState<string>("");

  // Fetch all jobs available in simulated MongoDB on load and when the pipeline runs
  useEffect(() => {
    async function fetchJobs() {
      setJobsLoading(true);
      try {
        const res = await fetch("/api/v1/jobs/search?tech=Todas");
        if (res.ok) {
          const data = await res.json();
          setJobs(data);
          // Auto-select the first job if none is selected
          if (data.length > 0) {
            const firstJob = data[0];
            setSelectedJobId(firstJob.id);
            setSelectedJob(firstJob);
            setDropdownSearch(`${firstJob.company} - ${firstJob.job_title}`);
          } else {
            setSelectedJobId("");
            setSelectedJob(null);
            setDropdownSearch("");
          }
        }
      } catch (err) {
        console.error("Falha ao carregar vagas para o combo box:", err);
      } finally {
        setJobsLoading(false);
      }
    }
    fetchJobs();
  }, [lastRunTimestamp]);

  // Handle job selection change
  const handleJobChange = (jobId: string) => {
    setSelectedJobId(jobId);
    const job = jobs.find((j) => j.id === jobId) || null;
    setSelectedJob(job);
    if (job) {
      setDropdownSearch(`${job.company} - ${job.job_title}`);
    } else {
      setDropdownSearch("");
    }
  };

  // Automatically trigger Gemini analysis when selectedJob changes
  useEffect(() => {
    if (!selectedJobId) {
      setReport(null);
      return;
    }

    async function analyzeJob() {
      setLoading(true);
      setErrorMessage(null);
      setReport(null);

      try {
        const res = await fetch("/api/gemini/analyze-job", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobId: selectedJobId }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Ocorreu um erro ao gerar a análise da vaga.");
        }

        setReport(data.output);
      } catch (err: any) {
        console.error(err);
        setErrorMessage(
          err.message || "Erro de comunicação com o servidor. Verifique se o backend está ativo."
        );
      } finally {
        setLoading(false);
      }
    }

    analyzeJob();
  }, [selectedJobId]);

  const handleCopyReport = () => {
    if (!report) return;
    navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredJobsForSelect = jobs.filter((job) => {
    const search = dropdownSearch.toLowerCase();
    return (
      job.job_title.toLowerCase().includes(search) ||
      job.company.toLowerCase().includes(search) ||
      job.location.toLowerCase().includes(search) ||
      job.tags_extracted.some((t) => t.toLowerCase().includes(search))
    );
  });

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-6">
      
      {/* Header Banner */}
      <div className="flex items-center gap-3 pb-4 border-b border-gray-200">
        <div className="p-2.5 bg-blue-50 rounded-lg border border-blue-100 text-[#0a66c2]">
          <Sparkles className="w-5 h-5 animate-pulse" />
        </div>
        <div>
          <h3 className="text-lg font-bold font-sans text-gray-900 flex items-center gap-2">
            Análise Avançada de Vagas (Gemini AI)
          </h3>
          <p className="text-xs text-gray-500 font-sans">
            Selecione uma vaga capturada pelo Scraper e processada pelo PySpark para obter dados enriquecidos e insights de inteligência de mercado com Gemini.
          </p>
        </div>
      </div>

      {/* Selector and Table layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left Side: Combo Box Selector + Organised Table View */}
        <div className="xl:col-span-6 space-y-4">
          
          {/* Job Selection combo box */}
          <div className="bg-gray-50 p-4 border border-gray-200 rounded-xl">
            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Selecione uma Vaga no Banco de Dados Analítico
            </label>
            {jobsLoading ? (
              <div className="h-9 flex items-center justify-center bg-white border border-gray-200 rounded-lg text-xs text-gray-400">
                <div className="w-4 h-4 border-2 border-gray-300 border-t-[#0a66c2] rounded-full animate-spin mr-2" />
                Buscando vagas no Banco de Dados...
              </div>
            ) : jobs.length === 0 ? (
              <div className="text-xs text-red-500 bg-red-50 p-2.5 rounded-lg border border-red-100 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                <span>Nenhuma vaga encontrada. Execute o pipeline para popular o banco de dados.</span>
              </div>
            ) : (
              <div className="relative">
                {/* Backdrop overlay to close on outside click */}
                {isOpen && (
                  <div 
                    className="fixed inset-0 z-10 bg-transparent" 
                    onClick={() => setIsOpen(false)} 
                  />
                )}
                
                {/* Searchable Combobox Input Trigger */}
                <div className="relative z-20">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Pesquise por cargo, empresa, ou tags..."
                    value={dropdownSearch}
                    onChange={(e) => {
                      setDropdownSearch(e.target.value);
                      setIsOpen(true);
                    }}
                    onFocus={() => setIsOpen(true)}
                    className="w-full bg-white border border-gray-200 hover:border-gray-300 focus:border-[#0a66c2] rounded-lg pl-10 pr-16 py-2.5 text-xs font-semibold text-gray-800 font-sans focus:outline-none focus:ring-1 focus:ring-[#0a66c2] transition-all"
                  />
                  {dropdownSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownSearch("");
                        setIsOpen(true);
                      }}
                      className="absolute right-10 top-3 text-[10px] text-gray-400 hover:text-gray-600 transition-colors"
                      title="Limpar busca"
                    >
                      ✕
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className="absolute right-0 inset-y-0 flex items-center px-3.5 text-gray-500 border-l border-gray-200 bg-gray-50 rounded-r-lg hover:bg-gray-100 transition-all cursor-pointer"
                  >
                    <ChevronRight className={`w-4 h-4 transition-transform duration-200 ${isOpen ? "rotate-90" : "rotate-0"}`} />
                  </button>
                </div>

                {/* Dropdown Options Box */}
                {isOpen && (
                  <div className="absolute z-30 w-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-gray-100 animate-in fade-in slide-in-from-top-1 duration-150">
                    {filteredJobsForSelect.length === 0 ? (
                      <div className="p-4 text-xs text-gray-400 text-center font-sans">
                        Nenhuma vaga encontrada para "{dropdownSearch}"
                      </div>
                    ) : (
                      filteredJobsForSelect.map((job) => {
                        const isSelected = job.id === selectedJobId;
                        return (
                          <button
                            key={job.id}
                            type="button"
                            onClick={() => {
                              handleJobChange(job.id);
                              setIsOpen(false);
                            }}
                            className={`w-full text-left p-3.5 text-xs font-sans transition-all flex flex-col gap-1 hover:bg-blue-50/50 cursor-pointer ${
                              isSelected ? "bg-blue-50/40 border-l-4 border-l-[#0a66c2] pl-2.5" : "pl-3.5"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className={`font-bold ${isSelected ? "text-[#0a66c2]" : "text-gray-900"}`}>
                                {job.job_title}
                              </span>
                              <span className="text-[9px] font-mono font-bold text-gray-400 uppercase bg-gray-100 border border-gray-150 px-1.5 py-0.5 rounded">
                                {job.id}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-gray-500 text-[10px] mt-0.5">
                              <span className="font-semibold text-gray-600">{job.company} • {job.location}</span>
                              <span className="font-mono text-emerald-600 font-bold">{job.salary_estimate}</span>
                            </div>
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {job.tags_extracted.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-1.5 py-0.5 bg-blue-50 border border-blue-100 text-[#004182] rounded text-[9px] font-mono font-bold"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Organised Table Display of selected Job */}
          {selectedJob ? (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-[#0a66c2]" />
                  Ficha Cadastral da Vaga (Dados Consolidados)
                </span>
                <span className="text-[10px] font-mono font-bold bg-blue-50 border border-blue-200 text-[#0a66c2] px-2 py-0.5 rounded-full uppercase">
                  ID: {selectedJob.id}
                </span>
              </div>
              <div className="divide-y divide-gray-150 text-xs font-sans text-gray-700">
                {/* Job Title Row */}
                <div className="p-4 grid grid-cols-3 gap-4 items-center">
                  <span className="font-semibold text-gray-500">Título do Cargo</span>
                  <span className="col-span-2 font-bold text-gray-900 text-sm">{selectedJob.job_title}</span>
                </div>
                
                {/* Company Row */}
                <div className="p-4 grid grid-cols-3 gap-4 items-center">
                  <span className="font-semibold text-gray-500">Empresa / Avaliação</span>
                  <div className="col-span-2 flex items-center gap-2">
                    <span className="font-bold text-gray-800 bg-gray-100 border border-gray-200 px-2.5 py-1 rounded-md">
                      {selectedJob.company}
                    </span>
                    <span className="flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-bold font-mono">
                      ★ {selectedJob.rating.toFixed(1)}
                    </span>
                  </div>
                </div>

                {/* Location / Address Row */}
                <div className="p-4 grid grid-cols-3 gap-4 items-center">
                  <span className="font-semibold text-gray-500">Endereço / Localização</span>
                  <div className="col-span-2 flex items-center gap-1.5 text-gray-900 font-semibold">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>{selectedJob.location || "Não informado"}</span>
                  </div>
                </div>

                {/* Salary Range Row */}
                <div className="p-4 grid grid-cols-3 gap-4 items-center">
                  <span className="font-semibold text-gray-500">Salário Estimado</span>
                  <div className="col-span-2 flex items-center gap-1.5 text-emerald-600 font-bold font-mono text-sm">
                    <Coins className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{selectedJob.salary_estimate}</span>
                  </div>
                </div>

                {/* Extracted Technologies Row */}
                <div className="p-4 grid grid-cols-3 gap-4 items-start">
                  <span className="font-semibold text-gray-500 pt-1">Tecnologias Pedidas</span>
                  <div className="col-span-2 flex flex-wrap gap-1.5">
                    {selectedJob.tags_extracted.map((tag) => (
                      <span 
                        key={tag} 
                        className="px-2 py-1 bg-blue-50 border border-blue-100 text-[10px] text-[#004182] rounded font-mono font-bold"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Source stats metadata row */}
                <div className="p-4 grid grid-cols-3 gap-4 items-center bg-gray-50/50">
                  <span className="font-semibold text-gray-500">Origem & Tamanho</span>
                  <div className="col-span-2 text-[10px] text-gray-500 font-mono">
                    <span className="font-semibold">{selectedJob.original_html_size_kb.toFixed(1)} KB</span> de código limpos para{" "}
                    <span className="font-semibold">{selectedJob.cleansed_text_length}</span> caracteres.
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center bg-gray-50/50 rounded-xl border border-dashed border-gray-300 text-gray-400 text-xs">
              <Info className="w-8 h-8 text-gray-300 mb-2" />
              Nenhuma vaga selecionada.
            </div>
          )}
        </div>

        {/* Right Side: Gemini Report Analysis Panel */}
        <div className="xl:col-span-6 flex flex-col h-[520px] bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm relative">
          
          {/* Header Toolbar */}
          <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-200 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <BookmarkCheck className="w-4 h-4 text-[#0a66c2]" />
              <span className="text-xs font-sans font-bold text-gray-700">Preparatório de IA (Gemini 3.5 Flash)</span>
            </div>
            {report && (
              <button
                onClick={handleCopyReport}
                className={`flex items-center gap-1.5 text-xs font-sans px-2.5 py-1 rounded cursor-pointer active:scale-95 transition-all shadow-sm ${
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
                    <span>Copiar Preparatório</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Analysis Report Content */}
          <div className="flex-1 p-5 overflow-y-auto select-text bg-white">
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full border-4 border-blue-100 border-t-[#0a66c2] animate-spin" />
                  <Sparkles className="w-5 h-5 text-[#0a66c2] absolute inset-0 m-auto animate-pulse" />
                </div>
                <div>
                  <h5 className="text-sm font-bold text-gray-800 font-sans">IA Gerando Preparatório Customizado...</h5>
                  <p className="text-xs text-gray-400 font-sans mt-1 max-w-sm mx-auto">
                    Analisando a ficha da vaga, cruzando tecnologias com o pipeline de dados de produção e gerando insights de mercado e preparação técnica.
                  </p>
                </div>
              </div>
            ) : errorMessage ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-4 space-y-3">
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-600 text-xs font-mono max-w-md">
                  {errorMessage}
                </div>
                <p className="text-xs text-gray-400 font-sans">
                  Insira uma chave API válida do Gemini no painel de Secrets para ativar esta funcionalidade.
                </p>
              </div>
            ) : report ? (
              <div className="text-gray-700 text-xs leading-relaxed font-sans space-y-4 max-w-none pr-1">
                <div className="markdown-body">
                  {report.split("\n\n").map((paragraph, index) => {
                    if (paragraph.startsWith("###") || paragraph.startsWith("####") || paragraph.startsWith("**") || paragraph.startsWith("##") || paragraph.startsWith("#")) {
                      return (
                        <h4 key={index} className="text-sm font-bold font-sans text-[#0a66c2] mt-5 mb-2 border-b border-gray-150 pb-1 flex items-center gap-1.5">
                          <GraduationCap className="w-4 h-4 text-[#0a66c2] shrink-0" />
                          {paragraph.replace(/[#*]/g, "").trim()}
                        </h4>
                      );
                    }
                    if (paragraph.trim().startsWith("-") || paragraph.trim().startsWith("*")) {
                      return (
                        <ul key={index} className="list-disc pl-5 space-y-1.5 my-2">
                          {paragraph.split("\n").map((li, liIdx) => (
                            <li key={liIdx} className="text-gray-700 font-sans">
                              {li.replace(/^[\s-*]+/, "").trim()}
                            </li>
                          ))}
                        </ul>
                      );
                    }
                    return (
                      <p key={index} className="text-gray-700 font-sans leading-relaxed my-2 whitespace-pre-line">
                        {paragraph}
                      </p>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 space-y-3">
                <Info className="w-8 h-8 text-gray-300" />
                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-500">Aguardando Seleção de Vaga</h5>
                  <p className="text-xs text-gray-400 font-sans mt-1 max-w-xs mx-auto">
                    Selecione uma das vagas na caixa de seleção para ativar o processamento analítico do Gemini AI.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Footer warning */}
          <div className="bg-gray-50 border-t border-gray-200 px-4 py-2.5 shrink-0 text-[10px] text-gray-400 font-mono text-center">
            🔒 Processado no Servidor: Suas chaves de API permanecem 100% ocultas e seguras.
          </div>

        </div>

      </div>

    </div>
  );
};
