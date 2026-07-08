import React from "react";
import { 
  Database, 
  Calendar, 
  Zap, 
  Server, 
  Radio, 
  LayoutDashboard, 
  ArrowRight,
  Sparkles
} from "lucide-react";
import { PipelineStep } from "../types";

interface PipelineCanvasProps {
  steps: PipelineStep[];
  selectedStepId: string;
  onSelectStep: (stepId: string) => void;
  isRunning: boolean;
  activeStepIndex: number;
}

export const PipelineCanvas: React.FC<PipelineCanvasProps> = ({
  steps,
  selectedStepId,
  onSelectStep,
  isRunning,
  activeStepIndex,
}) => {
  const getStepIcon = (iconName: string) => {
    switch (iconName) {
      case "Database": return <Database className="w-5 h-5" />;
      case "Calendar": return <Calendar className="w-5 h-5" />;
      case "Zap": return <Zap className="w-5 h-5" />;
      case "Server": return <Server className="w-5 h-5" />;
      case "Radio": return <Radio className="w-5 h-5" />;
      case "LayoutDashboard": return <LayoutDashboard className="w-5 h-5" />;
      default: return <Database className="w-5 h-5" />;
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 relative overflow-hidden shadow-sm">
      {/* Decorative Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#eef1f6_1px,transparent_1px),linear-gradient(to_bottom,#eef1f6_1px,transparent_1px)] bg-[size:24px_24px] opacity-40 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />

      <div className="relative z-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h3 className="text-lg font-bold font-sans text-gray-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#0a66c2]" />
              Arquitetura Interativa do Pipeline
            </h3>
            <p className="text-xs text-gray-500 font-sans mt-0.5">
              Clique em qualquer etapa para visualizar os padrões arquiteturais, código de produção e termos de RH para ATS.
            </p>
          </div>
          {isRunning && (
            <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-full text-xs font-mono text-[#0a66c2] animate-pulse self-start md:self-auto">
              <span className="w-2 h-2 rounded-full bg-[#0a66c2]" />
              Processando Fluxo em Tempo Real
            </div>
          )}
        </div>

        {/* Horizontal Node Flowchart (responsive stack on mobile, grid/flex on desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 md:gap-2 items-center relative py-4">
          {steps.map((step, idx) => {
            const isSelected = selectedStepId === step.id;
            const isActiveSimStep = isRunning && activeStepIndex === idx;
            const isProcessed = isRunning && activeStepIndex > idx;

            // Determine border and background styles based on status
            let borderStyle = "border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-white text-gray-700";
            let iconColor = "text-gray-400";
            let textColor = "text-gray-700 font-medium";

            if (isSelected) {
              borderStyle = "border-[#0a66c2] bg-blue-50/50 ring-2 ring-blue-100 shadow-sm";
              iconColor = "text-[#0a66c2]";
              textColor = "text-blue-900 font-semibold";
            } else if (isActiveSimStep) {
              borderStyle = "border-amber-500 bg-amber-50/50 ring-4 ring-amber-100 animate-pulse";
              iconColor = "text-amber-600";
              textColor = "text-amber-800 font-semibold";
            } else if (isProcessed) {
              borderStyle = "border-emerald-500 bg-emerald-50/10";
              iconColor = "text-emerald-600";
              textColor = "text-gray-800";
            }

            return (
              <React.Fragment key={step.id}>
                {/* Node Box */}
                <button
                  id={`node-${step.id}`}
                  onClick={() => onSelectStep(step.id)}
                  className={`w-full flex md:flex-col items-center md:justify-center p-4 rounded-xl border text-left md:text-center transition-all duration-300 cursor-pointer ${borderStyle}`}
                >
                  <div className={`p-2.5 rounded-lg bg-white border ${isSelected ? 'border-[#0a66c2]/30' : 'border-gray-200'} ${iconColor} mb-0 md:mb-3 mr-4 md:mr-0 shrink-0 shadow-sm`}>
                    {getStepIcon(step.icon)}
                  </div>
                  <div className="flex-1 md:w-full min-w-0">
                    <div className="text-[10px] uppercase font-mono tracking-widest text-gray-400 mb-0.5 font-bold">
                      {step.name}
                    </div>
                    <div className={`text-xs truncate ${textColor}`}>
                      {step.title.split(" & ")[0]}
                    </div>
                  </div>
                </button>

                {/* Arrow Connector (hide on last item, show horizontally on desktop, vertically on mobile) */}
                {idx < steps.length - 1 && (
                  <div className="flex justify-center items-center h-4 md:h-auto my-1 md:my-0 text-gray-300 md:col-span-1 md:relative">
                    <ArrowRight className="w-4 h-4 rotate-90 md:rotate-0 text-gray-300 hidden md:block" />
                    {/* Animated Line Connector for Active Flow on Desktop */}
                    {isRunning && activeStepIndex >= idx && (
                      <div className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-[#0a66c2] to-amber-500 hidden md:block z-0 animate-pulse" />
                    )}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Selected Step Deep Dive Panel */}
        {selectedStepId && (() => {
          const step = steps.find(s => s.id === selectedStepId);
          if (!step) return null;
          return (
            <div className="mt-8 bg-gray-50 border border-gray-200 rounded-xl p-5 md:p-6 transition-all duration-300">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-white border border-gray-200 text-[#0a66c2] shadow-sm">
                    {getStepIcon(step.icon)}
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#0a66c2] font-semibold">{step.name}</span>
                    <h4 className="text-base font-bold font-sans text-gray-900">{step.title}</h4>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm">
                  <span className="text-[10px] font-mono text-gray-500">Arquivo de Produção:</span>
                  <span className="text-xs font-mono text-blue-600 font-semibold">{step.codeFilename}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                  <div>
                    <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">O que essa etapa faz?</h5>
                    <p className="text-sm text-gray-700 leading-relaxed font-sans">{step.description}</p>
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-amber-700 uppercase tracking-wider mb-1.5">Por que escolher essa tecnologia em produção?</h5>
                    <p className="text-sm text-gray-700 leading-relaxed font-sans">{step.whyItsCool}</p>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4 flex flex-col justify-between shadow-sm">
                  <div>
                    <h5 className="text-xs font-bold text-[#0a66c2] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      Palavras-Chave (ATS)
                    </h5>
                    <p className="text-xs text-gray-500 font-sans mb-3">
                      Termos essenciais para colocar no seu CV/README para passar em triagens de RH robôs:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {step.keyBuzzwords.map((buzz, bIdx) => (
                        <span 
                          key={bIdx} 
                          className="text-[10px] font-mono px-2 py-1 rounded bg-gray-50 text-blue-900 border border-blue-100 font-semibold"
                        >
                          {buzz}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-[11px] text-gray-400 font-sans mt-4 pt-4 border-t border-gray-150 flex items-center justify-between">
                    <span>Etapa {steps.indexOf(step) + 1} de {steps.length}</span>
                    <span className="text-[#0a66c2] hover:underline cursor-pointer flex items-center gap-1 font-medium">
                      Ver Código Fonte Abaixo ↓
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
