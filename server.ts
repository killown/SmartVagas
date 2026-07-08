import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry headers as per guidelines
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY environment variable is not set.");
  }
  return new GoogleGenAI({
    apiKey: apiKey || "",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// Simulated Database / MongoDB In-Memory State
interface JobItem {
  id: string;
  rank: number;
  job_title: string;
  company: string;
  location: string;
  salary_estimate: string;
  tags_extracted: string[];
  original_html_size_kb: number;
  cleansed_text_length: number;
  rating: number;
  last_updated: string;
}

let simulatedMongoDB: {
  vagas_processadas: JobItem[];
  metadata: {
    last_run_timestamp: string;
    total_records_processed: number;
    duplicates_removed: number;
    nulls_imputed: number;
    db_indexes_created: string[];
    current_state: string; // 'idle' | 'running' | 'completed'
  };
} = {
  vagas_processadas: [
    { id: "v1", rank: 1, job_title: "Engenheiro(a) de Dados Pleno", company: "Nubank", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 9.000 - R$ 14.000", tags_extracted: ["Python", "Spark", "Airflow", "MongoDB", "Docker"], original_html_size_kb: 5.4, cleansed_text_length: 540, rating: 4.5, last_updated: "2026-07-08" },
    { id: "v2", rank: 2, job_title: "Data Platform Engineer", company: "Itaú Unibanco", location: "São Paulo, SP", salary_estimate: "R$ 10.000 - R$ 16.000", tags_extracted: ["Spark", "Airflow", "MongoDB", "SQL", "FastAPI"], original_html_size_kb: 4.8, cleansed_text_length: 450, rating: 4.3, last_updated: "2026-07-08" },
    { id: "v3", rank: 3, job_title: "Tech Lead de Dados", company: "Mercado Livre", location: "Florianópolis, SC - Remoto", salary_estimate: "R$ 16.000 - R$ 22.000", tags_extracted: ["Python", "Airflow", "Docker", "AWS", "SQL"], original_html_size_kb: 6.2, cleansed_text_length: 610, rating: 4.6, last_updated: "2026-07-08" },
    { id: "v4", rank: 4, job_title: "Pessoa Engenheira de Dados Sênior", company: "Stone", location: "Rio de Janeiro, RJ - Remoto", salary_estimate: "R$ 14.000 - R$ 19.000", tags_extracted: ["Python", "Spark", "SQL", "AWS", "Docker"], original_html_size_kb: 5.1, cleansed_text_length: 490, rating: 4.2, last_updated: "2026-07-08" },
    { id: "v5", rank: 5, job_title: "Analista de Dados Cloud", company: "PicPay", location: "Vitória, ES - Híbrido", salary_estimate: "R$ 7.000 - R$ 11.000", tags_extracted: ["Python", "SQL", "AWS", "FastAPI"], original_html_size_kb: 3.9, cleansed_text_length: 340, rating: 4.1, last_updated: "2026-07-08" },
    { id: "v6", rank: 6, job_title: "Engenheiro de Analytics Sênior", company: "XP Inc", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 13.000 - R$ 18.000", tags_extracted: ["Python", "SQL", "Airflow", "AWS"], original_html_size_kb: 5.7, cleansed_text_length: 530, rating: 4.4, last_updated: "2026-07-08" },
    { id: "v7", rank: 7, job_title: "Arquiteto de Big Data", company: "Ambev Tech", location: "Blumenau, SC - Remoto", salary_estimate: "R$ 17.000 - R$ 24.000", tags_extracted: ["Spark", "Airflow", "Docker", "AWS"], original_html_size_kb: 7.1, cleansed_text_length: 690, rating: 4.2, last_updated: "2026-07-08" },
    { id: "v8", rank: 8, job_title: "Especialista em Pipelines Spark", company: "Localiza", location: "Belo Horizonte, MG - Híbrido", salary_estimate: "R$ 15.000 - R$ 20.000", tags_extracted: ["Python", "Spark", "Docker", "SQL"], original_html_size_kb: 6.4, cleansed_text_length: 590, rating: 4.3, last_updated: "2026-07-08" },
    { id: "v9", rank: 9, job_title: "Engenheiro de MLOps", company: "QuintoAndar", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 12.000 - R$ 17.000", tags_extracted: ["Python", "Docker", "FastAPI", "MongoDB"], original_html_size_kb: 5.9, cleansed_text_length: 570, rating: 4.5, last_updated: "2026-07-08" },
    { id: "v10", rank: 10, job_title: "Data Lakehouse Engineer", company: "PagSeguro", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 11.000 - R$ 16.000", tags_extracted: ["Python", "Spark", "Airflow", "SQL", "AWS"], original_html_size_kb: 6.0, cleansed_text_length: 550, rating: 4.1, last_updated: "2026-07-08" },
    { id: "v11", rank: 11, job_title: "Desenvolvedor Backend de APIs de Dados", company: "CI&T", location: "Belo Horizonte, MG - Remoto", salary_estimate: "R$ 8.000 - R$ 12.500", tags_extracted: ["Python", "FastAPI", "Docker", "SQL"], original_html_size_kb: 4.5, cleansed_text_length: 420, rating: 4.4, last_updated: "2026-07-08" },
    { id: "v12", rank: 12, job_title: "Administrador de MongoDB NoSQL", company: "Loft", location: "Rio de Janeiro, RJ - Remoto", salary_estimate: "R$ 10.000 - R$ 15.000", tags_extracted: ["MongoDB", "Docker", "SQL", "AWS"], original_html_size_kb: 5.3, cleansed_text_length: 490, rating: 4.0, last_updated: "2026-07-08" },
    { id: "v13", rank: 13, job_title: "Coordenador de Governança de Dados", company: "Totvs", location: "Joinville, SC - Híbrido", salary_estimate: "R$ 14.000 - R$ 19.000", tags_extracted: ["SQL", "Airflow", "AWS"], original_html_size_kb: 6.3, cleansed_text_length: 610, rating: 4.2, last_updated: "2026-07-08" },
    { id: "v14", rank: 14, job_title: "Engenheiro de Dados Cloud (Azure/AWS)", company: "Accenture", location: "Recife, PE - Híbrido", salary_estimate: "R$ 9.500 - R$ 14.000", tags_extracted: ["Python", "SQL", "Docker", "AWS"], original_html_size_kb: 5.0, cleansed_text_length: 480, rating: 4.3, last_updated: "2026-07-08" },
    { id: "v15", rank: 15, job_title: "Engenheiro de Infraestrutura Big Data", company: "B2W Digital", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 13.000 - R$ 18.000", tags_extracted: ["Spark", "Airflow", "Docker", "AWS"], original_html_size_kb: 6.6, cleansed_text_length: 620, rating: 4.1, last_updated: "2026-07-08" },
    { id: "v16", rank: 16, job_title: "Cientista de Dados e Engenheiro NLP", company: "Gympass", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 12.500 - R$ 17.500", tags_extracted: ["Python", "Spark", "MongoDB", "FastAPI"], original_html_size_kb: 5.8, cleansed_text_length: 540, rating: 4.4, last_updated: "2026-07-08" }
  ],
  metadata: {
    last_run_timestamp: "2026-07-08 04:00:00 (Scheduled by Airflow DAG)",
    total_records_processed: 12480,
    duplicates_removed: 820,
    nulls_imputed: 340,
    db_indexes_created: ["idx_tags_extracted", "idx_company", "text_job_title"],
    current_state: "idle",
  },
};

// 1. API: Optimize Data Pipeline Infrastructure with Gemini
app.post("/api/gemini/optimize", async (req, res) => {
  try {
    const { workloadMetrics, systemBottleneck, targetThroughput } = req.body;

    const ai = getGeminiClient();

    const systemInstruction = `Você é um Engenheiro de Dados Principal e Arquiteto de Cloud especialista em Sistemas Distribuídos e Engenharia de Alta Performance.
Seu objetivo é analisar as métricas e gargalos fornecidos para o pipeline de dados (Scraper -> Airflow -> PySpark -> Database -> FastAPI -> React) e prescrever recomendações técnicas detalhadas para escalar o pipeline para produção.
Responda em PORTUGUÊS com formatação Markdown limpa e elegante, dividida em três seções estruturadas:
1. **Otimizações no PySpark & Cluster**: Recomendações de tuning de memória (driver/executor memory), estratégias de particionamento, persistência (caching/broadcasting) e compressão de dados.
2. **Robustez de Orquestração no Airflow**: Estratégias de concorrência, retentativas automáticas, monitoramento e particionamento de DAGs para alta disponibilidade.
3. **Escalabilidade na API e Banco de Dados**: Soluções de indexação avançadas, cache de leitura/gravação, concorrência no FastAPI e distribuição de carga (read replicas).`;

    const prompt = `Gargalo Identificado: ${systemBottleneck || "Uso excessivo de CPU no NLP e latência de gravação de registros"}
Métricas de Volume Atuais: ${workloadMetrics || "100.000 vagas diárias capturadas e processadas"}
Vazão de Destino Desejada: ${targetThroughput || "Processamento em tempo real com sub-segundo de latência na API FastAPI"}

Gere uma receita e plano de engenharia completo e acionável para otimizar essa infraestrutura de ponta a ponta.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    res.json({ output: response.text });
  } catch (error: any) {
    console.error("Gemini Pipeline Optimization Error:", error);
    res.status(500).json({
      error: "Falha ao processar otimização técnica via Gemini. Verifique os Secrets e a chave de API.",
      details: error.message,
    });
  }
});

// 1b. API: Analyze Job with Gemini
app.post("/api/gemini/analyze-job", async (req, res) => {
  try {
    const { jobId } = req.body;

    if (!jobId) {
      return res.status(400).json({ error: "Job ID is required." });
    }

    // Find the job in our simulated MongoDB collection
    const job = simulatedMongoDB.vagas_processadas.find((j) => j.id === jobId);
    if (!job) {
      return res.status(404).json({ error: "Vaga não encontrada no MongoDB simulado." });
    }

    const ai = getGeminiClient();

    const systemInstruction = `Você é um Arquiteto de Dados Principal e Tech Lead de Engenharia de Dados.
Seu objetivo é fornecer uma análise técnica detalhada da vaga e traçar o mapeamento e fit técnico da nossa arquitetura de produção em tempo real com os requisitos operacionais da empresa.
Responda em PORTUGUÊS com formatação Markdown limpa, moderna e organizada, usando obrigatoriamente os seguintes tópicos estruturados:
1. **Análise de Fit Tecnológico na ${job.company}**: Avaliação de como as demandas operacionais da vaga de "${job.job_title}" se alinham com a nossa pilha técnica (PySpark NLP distribuído, Apache Airflow, banco de dados NoSQL e APIs assíncronas de baixa latência).
2. **Implementação de Arquitetura em Produção**: Como o nosso pipeline integrado (BeautifulSoup Scraper -> Airflow DAG -> Spark Transformation -> NoSQL Storage -> FastAPI High-Throughput API -> React Dashboard) resolve diretamente os desafios reais de escalabilidade descritos ou sugeridos no perfil da vaga.
3. **Casos de Uso Avançados e Soluções**: Apresente 2 desafios de alta engenharia (como otimização de joins no Spark, tuning de banco NoSQL ou concorrência em APIs de leitura rápida) aplicados ao escopo dessa empresa, seguidos por soluções arquiteturais detalhadas de produção.`;

    const prompt = `Analise a seguinte oportunidade de Engenharia de Dados:
Cargo: ${job.job_title}
Empresa: ${job.company}
Localização: ${job.location}
Remuneração Estimada: ${job.salary_estimate}
Tecnologias de Interesse: ${job.tags_extracted.join(", ")}
Classificação Operacional: ${job.rating} / 5.0

Gere um relatório de viabilidade técnica, arquitetura de dados e alinhamento operacional completo.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    res.json({ output: response.text });
  } catch (error: any) {
    console.error("Gemini Job Analysis Error:", error);
    res.status(500).json({
      error: "Falha ao processar análise da vaga via Gemini. Verifique a chave de API nos Secrets do AI Studio.",
      details: error.message,
    });
  }
});

// 2. Simulated FastAPI Routes (Exposing data from NoSQL Mongo)
app.get("/api/v1/jobs/search", (req, res) => {
  // Simulate MongoDB Query: db.vagas_processadas.find({ tags_extracted: tech }).sort({ rank: 1 })
  const tech = req.query.tech as string;
  const company = req.query.company as string;
  let results = [...simulatedMongoDB.vagas_processadas];

  if (tech && tech !== "Todas") {
    results = results.filter((item) => 
      item.tags_extracted.some(t => t.toLowerCase() === tech.toLowerCase())
    );
  }

  if (company) {
    results = results.filter((item) => 
      item.company.toLowerCase().includes(company.toLowerCase())
    );
  }

  res.json(results);
});

app.get("/api/v1/pipeline/status", (req, res) => {
  res.json({
    status: "healthy",
    orchestration: "Apache Airflow (Status: ACTIVE, Schedule: @daily)",
    processing_engine: "Apache PySpark (Hadoop Cluster Ready)",
    database: "MongoDB Atlas (Cluster 0, Connected)",
    metadata: simulatedMongoDB.metadata,
  });
});

app.post("/api/v1/pipeline/run", (req, res) => {
  const { datasetType } = req.body;
  
  simulatedMongoDB.metadata.current_state = "running";
  
  // Simulate the data processing run
  setTimeout(() => {
    let newData: JobItem[] = [];
    let processed = 15000;
    let dupes = 750;
    let nulls = 210;

    if (datasetType === "data_engineering") {
      newData = [
        { id: "de1", rank: 1, job_title: "Engenheiro de Dados Sênior (Lakehouse)", company: "Nubank", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 15.000 - R$ 21.000", tags_extracted: ["Python", "Spark", "Airflow", "MongoDB", "SQL", "Docker", "AWS"], original_html_size_kb: 6.8, cleansed_text_length: 640, rating: 4.6, last_updated: new Date().toISOString().split("T")[0] },
        { id: "de2", rank: 2, job_title: "Pessoa Engenheira de Dados Pleno", company: "Itaú Unibanco", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 9.500 - R$ 14.000", tags_extracted: ["Spark", "Airflow", "MongoDB", "SQL", "Docker", "FastAPI"], original_html_size_kb: 5.2, cleansed_text_length: 510, rating: 4.4, last_updated: new Date().toISOString().split("T")[0] },
        { id: "de3", rank: 3, job_title: "Analytics Engineer Specialist", company: "Mercado Livre", location: "Florianópolis, SC - Remoto", salary_estimate: "R$ 14.000 - R$ 18.000", tags_extracted: ["Python", "Airflow", "SQL", "Docker", "AWS"], original_html_size_kb: 5.9, cleansed_text_length: 580, rating: 4.5, last_updated: new Date().toISOString().split("T")[0] },
        { id: "de4", rank: 4, job_title: "Data Platform Engineer Jr", company: "Stone", location: "Rio de Janeiro, RJ - Híbrido", salary_estimate: "R$ 6.000 - R$ 9.000", tags_extracted: ["Python", "SQL", "Docker", "AWS", "FastAPI"], original_html_size_kb: 4.1, cleansed_text_length: 390, rating: 4.1, last_updated: new Date().toISOString().split("T")[0] },
        { id: "de5", rank: 5, job_title: "Engenheiro de Dados (Big Data)", company: "PicPay", location: "Vitória, ES - Remoto", salary_estimate: "R$ 10.000 - R$ 15.000", tags_extracted: ["Python", "Spark", "Airflow", "SQL", "AWS"], original_html_size_kb: 5.5, cleansed_text_length: 490, rating: 4.2, last_updated: new Date().toISOString().split("T")[0] },
        { id: "de6", rank: 6, job_title: "Engenheiro de Analytics Pleno", company: "XP Inc", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 9.000 - R$ 13.000", tags_extracted: ["Python", "SQL", "Airflow", "Docker"], original_html_size_kb: 4.8, cleansed_text_length: 440, rating: 4.3, last_updated: new Date().toISOString().split("T")[0] },
        { id: "de7", rank: 7, job_title: "Data Architect (Big Data)", company: "Ambev Tech", location: "Blumenau, SC - Remoto", salary_estimate: "R$ 16.000 - R$ 22.000", tags_extracted: ["Spark", "Airflow", "Docker", "AWS", "SQL"], original_html_size_kb: 6.9, cleansed_text_length: 630, rating: 4.5, last_updated: new Date().toISOString().split("T")[0] },
        { id: "de8", rank: 8, job_title: "Líder Técnico de Engenharia de Dados", company: "Localiza", location: "Belo Horizonte, MG - Híbrido", salary_estimate: "R$ 15.500 - R$ 20.500", tags_extracted: ["Python", "Spark", "Airflow", "Docker", "SQL"], original_html_size_kb: 7.0, cleansed_text_length: 610, rating: 4.4, last_updated: new Date().toISOString().split("T")[0] },
        { id: "de9", rank: 9, job_title: "Engenheiro de Dados (Data Lake)", company: "QuintoAndar", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 11.500 - R$ 16.500", tags_extracted: ["Python", "Docker", "AWS", "MongoDB"], original_html_size_kb: 5.1, cleansed_text_length: 480, rating: 4.2, last_updated: new Date().toISOString().split("T")[0] },
        { id: "de10", rank: 10, job_title: "Engenheiro de Pipeline de Dados (NoSQL)", company: "Loft", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 10.500 - R$ 15.000", tags_extracted: ["Python", "MongoDB", "Docker", "FastAPI"], original_html_size_kb: 5.3, cleansed_text_length: 500, rating: 4.1, last_updated: new Date().toISOString().split("T")[0] },
        { id: "de11", rank: 11, job_title: "Arquiteto de Dados Cloud Sênior", company: "PagSeguro", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 17.000 - R$ 23.000", tags_extracted: ["Python", "Spark", "SQL", "AWS"], original_html_size_kb: 6.2, cleansed_text_length: 580, rating: 4.3, last_updated: new Date().toISOString().split("T")[0] },
        { id: "de12", rank: 12, job_title: "Engenheiro de Integração de Dados", company: "CI&T", location: "Campinas, SP - Remoto", salary_estimate: "R$ 8.500 - R$ 13.000", tags_extracted: ["Python", "Airflow", "FastAPI", "Docker", "SQL"], original_html_size_kb: 4.9, cleansed_text_length: 460, rating: 4.4, last_updated: new Date().toISOString().split("T")[0] }
      ];
      processed = 14500;
      dupes = 920;
      nulls = 280;
    } else if (datasetType === "data_science") {
      newData = [
        { id: "ds1", rank: 1, job_title: "Cientista de Dados Sênior (Machine Learning)", company: "Nubank", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 16.000 - R$ 22.000", tags_extracted: ["Python", "SQL", "MongoDB", "Docker", "AWS"], original_html_size_kb: 7.2, cleansed_text_length: 710, rating: 4.5, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ds2", rank: 2, job_title: "Machine Learning Engineer", company: "Itaú Unibanco", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 13.000 - R$ 18.000", tags_extracted: ["Python", "Spark", "Docker", "SQL", "FastAPI"], original_html_size_kb: 6.1, cleansed_text_length: 590, rating: 4.3, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ds3", rank: 3, job_title: "Analista de Data Science Pleno", company: "PicPay", location: "Vitória, ES - Remoto", salary_estimate: "R$ 8.500 - R$ 12.000", tags_extracted: ["Python", "SQL", "AWS"], original_html_size_kb: 4.5, cleansed_text_length: 410, rating: 4.1, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ds4", rank: 4, job_title: "Especialista em NLP / LLM", company: "Mercado Livre", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 18.000 - R$ 25.000", tags_extracted: ["Python", "FastAPI", "Docker", "AWS", "MongoDB"], original_html_size_kb: 8.0, cleansed_text_length: 830, rating: 4.6, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ds5", rank: 5, job_title: "Cientista de Dados (Precificação)", company: "Localiza", location: "Belo Horizonte, MG - Híbrido", salary_estimate: "R$ 9.000 - R$ 14.000", tags_extracted: ["Python", "SQL", "Spark"], original_html_size_kb: 5.0, cleansed_text_length: 470, rating: 4.2, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ds6", rank: 6, job_title: "Engenheiro de Visão Computacional", company: "Stone", location: "Rio de Janeiro, RJ - Remoto", salary_estimate: "R$ 12.000 - R$ 17.000", tags_extracted: ["Python", "Docker", "FastAPI"], original_html_size_kb: 5.8, cleansed_text_length: 520, rating: 4.3, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ds7", rank: 7, job_title: "Cientista de Dados e NLP Pleno", company: "QuintoAndar", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 10.000 - R$ 15.000", tags_extracted: ["Python", "MongoDB", "SQL"], original_html_size_kb: 4.9, cleansed_text_length: 460, rating: 4.4, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ds8", rank: 8, job_title: "Cientista de Dados (Crédito)", company: "XP Inc", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 11.000 - R$ 16.000", tags_extracted: ["Python", "SQL", "Spark", "AWS"], original_html_size_kb: 5.6, cleansed_text_length: 510, rating: 4.3, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ds9", rank: 9, job_title: "Especialista em Deep Learning", company: "Ambev Tech", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 15.000 - R$ 20.000", tags_extracted: ["Python", "Docker", "AWS"], original_html_size_kb: 6.4, cleansed_text_length: 590, rating: 4.5, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ds10", rank: 10, job_title: "Analytics Scientist", company: "Gympass", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 11.500 - R$ 16.500", tags_extracted: ["Python", "Spark", "MongoDB", "FastAPI"], original_html_size_kb: 5.5, cleansed_text_length: 520, rating: 4.4, last_updated: new Date().toISOString().split("T")[0] }
      ];
      processed = 9800;
      dupes = 540;
      nulls = 110;
    } else if (datasetType === "indeed_custom") {
      newData = [
        { id: "ind1", rank: 1, job_title: "Estágio em Desenvolvimento de Software", company: "Accenture", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 2.000 - R$ 2.800", tags_extracted: ["Python", "SQL", "Docker", "FastAPI"], original_html_size_kb: 5.8, cleansed_text_length: 520, rating: 4.2, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ind2", rank: 2, job_title: "Estágio de Engenharia de Software", company: "Itaú Unibanco", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 2.400 - R$ 3.100", tags_extracted: ["SQL", "Python", "Docker"], original_html_size_kb: 6.2, cleansed_text_length: 590, rating: 4.4, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ind3", rank: 3, job_title: "Estágio em Desenvolvimento Web Full Stack", company: "Totvs", location: "São Paulo, SP", salary_estimate: "R$ 1.800 - R$ 2.500", tags_extracted: ["Python", "SQL", "MongoDB"], original_html_size_kb: 4.9, cleansed_text_length: 410, rating: 4.1, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ind4", rank: 4, job_title: "Estagiário(a) de Software (Core Platform)", company: "Nubank", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 2.500 - R$ 3.200", tags_extracted: ["Python", "Docker", "AWS", "SQL"], original_html_size_kb: 7.1, cleansed_text_length: 680, rating: 4.5, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ind5", rank: 5, job_title: "Estagiário de DevOps / Infraestrutura", company: "Stone", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 2.200 - R$ 2.900", tags_extracted: ["AWS", "Docker", "Python"], original_html_size_kb: 5.5, cleansed_text_length: 490, rating: 4.3, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ind6", rank: 6, job_title: "Estágio em Engenharia de Dados", company: "XP Inc", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 2.300 - R$ 3.000", tags_extracted: ["Python", "SQL", "Airflow"], original_html_size_kb: 4.8, cleansed_text_length: 430, rating: 4.3, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ind7", rank: 7, job_title: "Estágio em Analytics", company: "PicPay", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 2.100 - R$ 2.700", tags_extracted: ["Python", "SQL", "MongoDB"], original_html_size_kb: 4.4, cleansed_text_length: 400, rating: 4.2, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ind8", rank: 8, job_title: "Estagiário de Ciência de Dados", company: "Mercado Livre", location: "Florianópolis, SC - Remoto", salary_estimate: "R$ 2.450 - R$ 3.150", tags_extracted: ["Python", "SQL", "Docker"], original_html_size_kb: 5.2, cleansed_text_length: 480, rating: 4.5, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ind9", rank: 9, job_title: "Estagiário de Business Intelligence", company: "QuintoAndar", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 2.000 - R$ 2.600", tags_extracted: ["SQL", "Python"], original_html_size_kb: 4.2, cleansed_text_length: 370, rating: 4.3, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ind10", rank: 10, job_title: "Estágio de Big Data Engineering", company: "Ambev Tech", location: "Blumenau, SC - Remoto", salary_estimate: "R$ 2.200 - R$ 2.900", tags_extracted: ["Spark", "SQL", "Python"], original_html_size_kb: 5.0, cleansed_text_length: 450, rating: 4.1, last_updated: new Date().toISOString().split("T")[0] }
      ];
      processed = 145;
      dupes = 18;
      nulls = 24;
    } else {
      // cloud_infrastructure
      newData = [
        { id: "ci1", rank: 1, job_title: "Arquiteto de Soluções de Dados Cloud", company: "Mercado Livre", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 17.000 - R$ 23.000", tags_extracted: ["AWS", "Docker", "SQL", "Airflow", "Python"], original_html_size_kb: 7.4, cleansed_text_length: 680, rating: 4.6, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ci2", rank: 2, job_title: "DevOps Engineer de Dados", company: "Stone", location: "Rio de Janeiro, RJ - Remoto", salary_estimate: "R$ 12.000 - R$ 17.000", tags_extracted: ["Docker", "AWS", "Airflow", "Python"], original_html_size_kb: 5.8, cleansed_text_length: 530, rating: 4.2, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ci3", rank: 3, job_title: "Cloud Data Architect", company: "Nubank", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 19.000 - R$ 26.000", tags_extracted: ["AWS", "MongoDB", "SQL", "Docker", "Spark"], original_html_size_kb: 8.5, cleansed_text_length: 790, rating: 4.5, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ci4", rank: 4, job_title: "Site Reliability Engineer (SRE) - Dados", company: "Itaú Unibanco", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 13.000 - R$ 18.000", tags_extracted: ["AWS", "Docker", "SQL", "FastAPI"], original_html_size_kb: 6.2, cleansed_text_length: 560, rating: 4.4, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ci5", rank: 5, job_title: "Engenheiro de Infraestrutura Cloud", company: "PicPay", location: "Vitória, ES - Remoto", salary_estimate: "R$ 11.000 - R$ 16.000", tags_extracted: ["AWS", "Docker", "FastAPI"], original_html_size_kb: 5.1, cleansed_text_length: 470, rating: 4.2, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ci6", rank: 6, job_title: "Arquiteto de Kubernetes e Cloud", company: "PagSeguro", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 15.000 - R$ 21.000", tags_extracted: ["Docker", "AWS", "SQL"], original_html_size_kb: 6.0, cleansed_text_length: 540, rating: 4.3, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ci7", rank: 7, job_title: "Cloud Database Administrator (NoSQL)", company: "Loft", location: "Rio de Janeiro, RJ - Remoto", salary_estimate: "R$ 12.000 - R$ 16.500", tags_extracted: ["AWS", "MongoDB", "Docker"], original_html_size_kb: 5.6, cleansed_text_length: 510, rating: 4.1, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ci8", rank: 8, job_title: "Cloud Infrastructure Specialist", company: "XP Inc", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 16.500 - R$ 22.000", tags_extracted: ["AWS", "Docker", "SQL", "Airflow"], original_html_size_kb: 6.8, cleansed_text_length: 610, rating: 4.4, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ci9", rank: 9, job_title: "Engenheiro DevOps (Big Data pipelines)", company: "Ambev Tech", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 12.500 - R$ 17.500", tags_extracted: ["AWS", "Docker", "Spark", "Airflow"], original_html_size_kb: 6.1, cleansed_text_length: 560, rating: 4.3, last_updated: new Date().toISOString().split("T")[0] },
        { id: "ci10", rank: 10, job_title: "Data DevSecOps Engineer", company: "QuintoAndar", location: "São Paulo, SP - Remoto", salary_estimate: "R$ 14.000 - R$ 19.000", tags_extracted: ["AWS", "Docker", "Python", "MongoDB"], original_html_size_kb: 6.4, cleansed_text_length: 585, rating: 4.5, last_updated: new Date().toISOString().split("T")[0] }
      ];
      processed = 6200;
      dupes = 310;
      nulls = 90;
    }

    simulatedMongoDB.vagas_processadas = newData;
    simulatedMongoDB.metadata = {
      last_run_timestamp: new Date().toISOString().replace("T", " ").substring(0, 19) + " (Orchestrated by Airflow)",
      total_records_processed: processed,
      duplicates_removed: dupes,
      nulls_imputed: nulls,
      db_indexes_created: ["idx_tags_extracted", "idx_company", "text_job_title"],
      current_state: "completed",
    };
  }, 1500);

  res.json({
    message: "Airflow triggered pipeline run successfully.",
    pipeline: "Web Scraper (BS4) -> PySpark NLP -> MongoDB Atlas",
    scheduler: "Apache Airflow (DAG: pipeline_vagas_dados)",
    triggered_at: new Date().toISOString(),
  });
});

// Reset pipeline simulation to default state
app.post("/api/v1/pipeline/reset", (req, res) => {
  simulatedMongoDB = {
    vagas_processadas: [
      { id: "v1", rank: 1, job_title: "Engenheiro(a) de Dados Pleno", company: "Nubank", location: "São Paulo, SP - Híbrido", salary_estimate: "R$ 9.000 - R$ 14.000", tags_extracted: ["Python", "Spark", "Airflow", "MongoDB", "Docker"], original_html_size_kb: 5.4, cleansed_text_length: 540, rating: 4.5, last_updated: "2026-07-08" },
      { id: "v2", rank: 2, job_title: "Data Platform Engineer", company: "Itaú Unibanco", location: "São Paulo, SP", salary_estimate: "R$ 10.000 - R$ 16.000", tags_extracted: ["Spark", "Airflow", "MongoDB", "SQL", "FastAPI"], original_html_size_kb: 4.8, cleansed_text_length: 450, rating: 4.3, last_updated: "2026-07-08" },
      { id: "v3", rank: 3, job_title: "Tech Lead de Dados", company: "Mercado Livre", location: "Florianópolis, SC - Remoto", salary_estimate: "R$ 16.000 - R$ 22.000", tags_extracted: ["Python", "Airflow", "Docker", "AWS", "SQL"], original_html_size_kb: 6.2, cleansed_text_length: 610, rating: 4.6, last_updated: "2026-07-08" },
      { id: "v4", rank: 4, job_title: "Pessoa Engenheira de Dados Sênior", company: "Stone", location: "Rio de Janeiro, RJ - Remoto", salary_estimate: "R$ 14.000 - R$ 19.000", tags_extracted: ["Python", "Spark", "SQL", "AWS", "Docker"], original_html_size_kb: 5.1, cleansed_text_length: 490, rating: 4.2, last_updated: "2026-07-08" },
      { id: "v5", rank: 5, job_title: "Analista de Dados Cloud", company: "PicPay", location: "Vitória, ES - Híbrido", salary_estimate: "R$ 7.000 - R$ 11.000", tags_extracted: ["Python", "SQL", "AWS", "FastAPI"], original_html_size_kb: 3.9, cleansed_text_length: 340, rating: 4.1, last_updated: "2026-07-08" },
    ],
    metadata: {
      last_run_timestamp: "2026-07-08 04:00:00 (Scheduled by Airflow DAG)",
      total_records_processed: 12480,
      duplicates_removed: 820,
      nulls_imputed: 340,
      db_indexes_created: ["idx_tags_extracted", "idx_company", "text_job_title"],
      current_state: "idle",
    },
  };
  res.json({ message: "Pipeline state reset successfully." });
});

// Setup Vite Dev Server / Static Asset Hosting
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Support modern catch-all path resolution
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[DataPipe Maestro] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
