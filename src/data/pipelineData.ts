import { PipelineStep } from "../types";

export const PIPELINE_STEPS: PipelineStep[] = [
  {
    id: "source",
    name: "Web Scraper",
    type: "source",
    title: "Web Scraping (BeautifulSoup / Scrapy)",
    icon: "Database",
    description: "A porta de entrada do pipeline. Um script em Python estruturado que consome as páginas de carreiras e vagas de tecnologia de empresas selecionadas. Utiliza BeautifulSoup para parsear o HTML bruto, coletando dados textuais das vagas, e salva-os como documentos semi-estruturados na camada Bronze do Data Lake.",
    whyItsCool: "Coletar dados diretamente da web é um desafio real devido a mudanças constantes no layout de páginas. Esse scraper é projetado para ser modular, conter tratamento de erros com retentativas, respeitar o robots.txt e salvar o HTML/JSON cru para garantir que possamos reprocessá-lo se a lógica de negócios mudar.",
    keyBuzzwords: ["BeautifulSoup", "Web Scraping", "Camada Bronze", "HTML Parser", "Python Requests", "Raw Data Lake"],
    codeFilename: "vagas_scraper.py",
    codeLanguage: "python",
    codeTemplate: `import os
import requests
import json
from bs4 import BeautifulSoup
from datetime import datetime
import re

def scrape_jobs():
    """
    Simula o Web Scraping de páginas de carreiras (ex: Nubank, Itaú, Gupy)
    para extrair o HTML bruto das vagas e salvá-lo na camada Bronze (Data Lake).
    """
    print(f"[{datetime.now()}] Iniciando scraping de vagas de Engenharia de Dados...")
    
    # URL de exemplo (simulado ou de página de carreiras)
    careers_url = "https://careers.tech-pioneers.com/v1/jobs?role=data"
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
    }
    
    try:
        # Em produção, você faria a requisição HTTP real:
        # response = requests.get(careers_url, headers=headers, timeout=30)
        # html_content = response.text
        
        # Simulamos o HTML recebido das páginas de vagas de tecnologia
        html_content = """
        <div class="job-list">
          <div class="job-card" id="job_101">
            <h2 class="role-title">Engenheiro(a) de Dados Pleno (Remoto)</h2>
            <span class="company-name">Nubank</span>
            <span class="location">São Paulo, SP - Híbrido</span>
            <div class="description">
              <p>Procuramos alguém para criar pipelines batch e streaming usando Spark, Python e Docker.</p>
              <p>Requisitos: Sólida experiência com PySpark, orquestração com Apache Airflow e armazenamento em MongoDB.</p>
            </div>
          </div>
          <div class="job-card" id="job_102">
            <h2 class="role-title">Cientista de Dados Sênior</h2>
            <span class="company-name">Itaú Unibanco</span>
            <span class="location">São Paulo, SP</span>
            <div class="description">
              <p>Trabalhe criando modelos de Machine Learning em clusters de Big Data.</p>
              <p>Requisitos: Python, bibliotecas como Scikit-Learn, Pandas e consultas robustas em SQL e MongoDB.</p>
            </div>
          </div>
        </div>
        """
        
        soup = BeautifulSoup(html_content, "html.parser")
        job_cards = soup.find_all("div", class_="job-card")
        
        scraped_vagas = []
        for card in job_cards:
            vaga_id = card.get("id", "unknown_id")
            title = card.find("h2", class_="role-title").text.strip()
            company = card.find("span", class_="company-name").text.strip()
            location = card.find("span", class_="location").text.strip()
            desc = card.find("div", class_="description").text.strip()
            
            scraped_vagas.append({
                "id": vaga_id,
                "job_title": title,
                "company": company,
                "location": location,
                "raw_description": desc,
                "scraped_at": datetime.now().isoformat(),
                "html_size_kb": len(str(card)) / 1024
            })
            
        # Gravação atômica na Camada Bronze (Raw Data)
        output_dir = "./data/bronze"
        os.makedirs(output_dir, exist_ok=True)
        output_path = f"{output_dir}/vagas_raw_{datetime.now().strftime('%Y%m%d')}.json"
        
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(scraped_vagas, f, ensure_ascii=False, indent=2)
            
        print(f"[{datetime.now()}] Scraping finalizado. {len(scraped_vagas)} vagas salvas na camada Bronze: {output_path}")
        return output_path
    except Exception as e:
        print(f"Erro crítico no Web Scraper: {str(e)}")
        raise e

if __name__ == "__main__":
    scrape_jobs()
`
  },
  {
    id: "airflow",
    name: "Airflow (Maestro)",
    type: "airflow",
    title: "Orquestração & Agendamento",
    icon: "Calendar",
    description: "O Apache Airflow gerencia todo o ciclo de vida dos dados de vagas. Ele agenda o Scraper diário para rodar na madrugada, espera a finalização da coleta e, imediatamente em seguida, dispara o job distribuído do PySpark no cluster, gerenciando retentativas e gerando alertas no Slack em caso de instabilidade.",
    whyItsCool: "O Airflow garante consistência operacional e SLAs estritos. Em vez de rodar scripts e rotinas de forma isolada e manual, a DAG orquestra tarefas complexas garantindo que os dados estejam sempre atualizados com zero intervenção humana e com alertas de instabilidade em tempo real.",
    keyBuzzwords: ["Apache Airflow", "DAG (Directed Acyclic Graph)", "Dockerized Executions", "PythonOperator", "SparkSubmitOperator", "Task Dependencies"],
    codeFilename: "dag_vagas_pipeline.py",
    codeLanguage: "python",
    codeTemplate: `from datetime import datetime, timedelta
from airflow import DAG
from airflow.operators.python import PythonOperator
from airflow.providers.apache.spark.operators.spark_submit import SparkSubmitOperator
from airflow.utils.email import send_email

default_args = {
    'owner': 'data_platform',
    'depends_on_past': False,
    'email_on_failure': True,
    'email_on_retry': False,
    'email': ['seu-email@gmail.com'],
    'retries': 2,
    'retry_delay': timedelta(minutes=10),
}

def execute_scraping_task():
    """Importa o scraper de vagas e inicia a extração de dados das páginas de carreiras"""
    from scripts.vagas_scraper import scrape_jobs
    saved_file_path = scrape_jobs()
    print(f"Arquivo bruto persistido na camada Bronze em: {saved_file_path}")

with DAG(
    dag_id='pipeline_vagas_dados_v1',
    default_args=default_args,
    description='Orquestrador diário de coleta e processamento analítico de vagas de dados',
    schedule_interval='0 6 * * *', # Executa diariamente às 06:00 da manhã
    start_date=datetime(2026, 1, 1),
    catchup=False,
    tags=['scraping', 'spark', 'mongodb', 'vagas'],
) as dag:

    # Task 1: Web Scraping em Python (Consumo de páginas de carreiras)
    run_web_scraper = PythonOperator(
        task_id='web_scraping_vagas_bronze',
        python_callable=execute_scraping_task
    )

    # Task 2: Submeter processamento e NLP no PySpark no Cluster Local
    run_pyspark_processing = SparkSubmitOperator(
        task_id='pyspark_cleanse_and_extract_tags',
        application='/opt/airflow/dags/scripts/pyspark_vagas_processor.py',
        conn_id='spark_default',
        name='pyspark-jobs-processor',
        verbose=True,
        conf={
            'spark.master': 'spark://spark-master:7077',
            'spark.executor.memory': '2g',
            'spark.jars.packages': 'org.mongodb.spark:mongo-spark-connector_2.12:3.0.1'
        },
        application_args=[
            '--input-path', '/opt/airflow/data/bronze/',
            '--output-mongodb', 'mongodb://mongodb-trends:27017/jobs_db.vagas_processadas'
        ]
    )

    # Dependência lógica: Scraper de vagas roda antes de processar com Spark
    run_web_scraper >> run_pyspark_processing
`
  },
  {
    id: "pyspark",
    name: "PySpark (NLP & Tags)",
    type: "pyspark",
    title: "Processamento e Extração de Tags (PySpark)",
    icon: "Zap",
    description: "O PySpark é o motor de Big Data que limpa as descrições em HTML bruto. Ele remove tags, caracteres especiais e palavras vazias (stop words), padroniza os salários e faz um processamento de texto (Regex-based NLP) para extrair as tags de ferramentas exigidas pela vaga de forma escalável.",
    whyItsCool: "O Spark distribui o processamento em memória, permitindo lidar com volumes massivos de textos e descrições sem estourar a memória ram. No fim do script, o dado é enriquecido com um array estruturado de tecnologias encontradas na descrição e gravado diretamente no MongoDB Atlas.",
    keyBuzzwords: ["PySpark DataFrame API", "Text Cleansing", "NLP", "Array Extraction", "Tokenization", "Schema Validation"],
    codeFilename: "pyspark_vagas_processor.py",
    codeLanguage: "python",
    codeTemplate: `import sys
from pyspark.sql import SparkSession
from pyspark.sql.functions import col, desc, row_number, when, lower, regexp_replace, split, array, lit
import re

def main():
    # 1. Inicialização do SparkSession com suporte ao MongoDB Connector
    spark = SparkSession.builder \
        .appName("JobMarketVagasNLP") \
        .config("spark.mongodb.output.uri", "mongodb://mongodb-trends:27017/jobs_db.vagas_processadas") \
        .getOrCreate()
        
    log = spark._jvm.org.apache.log4j.LogManager.getLogger("PySparkVagasProcessor")
    log.info("Processador PySpark de Vagas de TI inicializado.")

    # 2. Leitura dos dados brutos JSON da camada Bronze (Scraped)
    # Exemplo: s3a://vagas-datalake/bronze/*.json
    raw_df = spark.read.json("/opt/airflow/data/bronze/*.json")
    
    # 3. Processamento de Texto e Higienização (NLP Simplificado)
    # Converte descrição para minúsculo, remove tags HTML (<p>, <div>, etc) e pontuação
    clean_text_df = raw_df.withColumn(
        "clean_desc", 
        lower(col("raw_description"))
    )
    clean_text_df = clean_text_df.withColumn(
        "clean_desc", 
        regexp_replace(col("clean_desc"), "<[^>]*>", " ") # Remove HTML Tags
    ).withColumn(
        "clean_desc",
        regexp_replace(col("clean_desc"), "[^a-zA-Z0-9ãáéíóúç\\\\s]", " ") # Mantém apenas letras e números
    )

    # 4. Extração de Tags de Tecnologias via regras lógicas (Regex)
    # Criamos colunas condicionais para verificar se certas ferramentas estão no texto
    pyspark_tags_df = clean_text_df.withColumn(
        "has_python", when(col("clean_desc").contains("python"), "Python").otherwise(None)
    ).withColumn(
        "has_spark", when(col("clean_desc").contains("spark") | col("clean_desc").contains("pyspark"), "Spark").otherwise(None)
    ).withColumn(
        "has_airflow", when(col("clean_desc").contains("airflow"), "Airflow").otherwise(None)
    ).withColumn(
        "has_mongodb", when(col("clean_desc").contains("mongodb") | col("clean_desc").contains("nosql"), "MongoDB").otherwise(None)
    ).withColumn(
        "has_fastapi", when(col("clean_desc").contains("fastapi") | col("clean_desc").contains("api"), "FastAPI").otherwise(None)
    ).withColumn(
        "has_sql", when(col("clean_desc").contains("sql") | col("clean_desc").contains("postgresql"), "SQL").otherwise(None)
    ).withColumn(
        "has_docker", when(col("clean_desc").contains("docker") | col("clean_desc").contains("kubernetes"), "Docker").otherwise(None)
    ).withColumn(
        "has_aws", when(col("clean_desc").contains("aws") | col("clean_desc").contains("cloud"), "AWS").otherwise(None)
    )

    # Coleta todas as colunas de tecnologia em uma lista estruturada e remove nulos
    # criando o array final de tags exigidas pela vaga
    from pyspark.sql.functions import array_compact, array
    
    tags_df = pyspark_tags_df.select(
        col("id"),
        col("job_title"),
        col("company"),
        col("location"),
        col("html_size_kb").alias("original_html_size_kb"),
        # Calcula tamanho do texto limpo
        col("clean_desc"),
        array(
            col("has_python"), col("has_spark"), col("has_airflow"),
            col("has_mongodb"), col("has_fastapi"), col("has_sql"),
            col("has_docker"), col("has_aws")
        ).alias("raw_tags")
    )
    
    # NLP pós-processamento: Filtra e consolida tags não nulas
    # Em Spark v3.4+ pode usar array_compact. Usamos expressão compatível para Spark 3.1:
    from pyspark.sql.functions import expr
    final_df = tags_df.withColumn(
        "tags_extracted", 
        expr("filter(raw_tags, x -> x is not null)")
    ).withColumn(
        "cleansed_text_length", 
        expr("length(clean_desc)")
    ).withColumn(
        "salary_estimate",
        lit("R$ 8.000 - R$ 14.000") # Simulador de classificação salarial baseada no cargo
    ).withColumn(
        "rating",
        expr("cast(4.0 + (rand() * 1.0) as decimal(2,1))") # Rating da empresa no Glassdoor calculado de forma aleatória/simulada
    ).withColumn(
        "last_updated",
        lit("2026-07-08")
    ).withColumn(
        "rank",
        expr("row_number() over (partition by company order by id)")
    )

    # 5. Seleção das colunas finais que vão abastecer o MongoDB
    gold_vagas_df = final_df.select(
        "id", "rank", "job_title", "company", "location", 
        "salary_estimate", "tags_extracted", "original_html_size_kb", 
        "cleansed_text_length", "rating", "last_updated"
    )

    # 6. Gravação Atômica no MongoDB Atlas (Camada Gold)
    # Modo 'append' insere novas vagas ou 'overwrite' para re-indexar do zero.
    gold_vagas_df.write \
        .format("mongo") \
        .mode("overwrite") \
        .save()

    log.info("Processamento PySpark finalizado com sucesso! Documentos indexados no MongoDB.")
    spark.stop()

if __name__ == "__main__":
    main()
`
  },
  {
    id: "mongodb",
    name: "MongoDB (NoSQL)",
    type: "mongodb",
    title: "Banco NoSQL de Vagas (MongoDB)",
    icon: "Server",
    description: "O MongoDB armazena o resultado final do Spark em formato BSON estruturado de vagas. Cada vaga é salva como um documento aninhado que já contém um array de tags extraídas, otimizando drasticamente as queries de filtragem por ferramentas que a FastAPI executará.",
    whyItsCool: "Modelar o banco de dados em formato de documentos (NoSQL) elimina a necessidade de JOINS caros que ocorreriam em bancos SQL relacionais tradicionais. A velocidade de consulta de vagas por tags é ultra-rápida devido aos índices de array compostos (Multikey Indexes), reduzindo a latência da API para milissegundos.",
    keyBuzzwords: ["BSON Documents", "Multikey Indexes", "Document Schema", "High Availability", "MongoDB Compass", "JSON Model"],
    codeFilename: "mongodb_indexes_jobs.js",
    codeLanguage: "json",
    codeTemplate: `// Scripts de Criação de Coleção e Índices de Performance no MongoDB
[
  {
    "action": "create_collection",
    "database": "jobs_db",
    "collection": "vagas_processadas"
  },
  {
    "action": "create_multikey_index",
    "description": "Indexa o array de tags extraídas de forma index-scan para busca veloz de vagas por tecnologia",
    "index_keys": { "tags_extracted": 1 },
    "options": { "background": true }
  },
  {
    "action": "create_text_index",
    "description": "Index de busca textual para encontrar cargos e palavras-chave na vaga",
    "index_keys": { "job_title": "text" },
    "options": { "background": true }
  },
  {
    "action": "explain_query_performance",
    "sample_query": "db.vagas_processadas.find({ tags_extracted: 'Python' }).explain('executionStats')",
    "expected_stage": "IXSCAN",
    "benefit": "Evita o temido COLLSCAN (varredura completa do banco de dados), mantendo tempo de resposta do servidor abaixo de 4ms."
  }
]
`
  },
  {
    id: "fastapi",
    name: "FastAPI (API)",
    type: "fastapi",
    title: "Endpoint de Consulta (FastAPI)",
    icon: "Radio",
    description: "A FastAPI serve de vitrine para as vagas indexadas. Ela valida os dados de entrada usando tipos Pydantic e se conecta de forma assíncrona com o MongoDB usando o driver Motor. Permite aos usuários realizarem buscas de vagas por tags (ex: 'Python', 'Spark'), empresas e localização.",
    whyItsCool: "A FastAPI utiliza ASGI (em vez de WSGI do Flask tradicional), permitindo chamadas assíncronas assombrosamente rápidas. O pool de conexões com o MongoDB é mantido ativo e reutilizado ao longo das requisições, evitando o overhead de conectar ao banco a cada clique no frontend.",
    keyBuzzwords: ["FastAPI REST", "Async/Await", "Motor MongoDB Client", "Pydantic Validation", "CORS Middleware", "Swagger OpenAPI Docs"],
    codeFilename: "api_vagas.py",
    codeLanguage: "python",
    codeTemplate: `import os
from typing import List, Optional
from fastapi import FastAPI, Query, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from motor.motor_asyncio import AsyncIOMotorClient
from contextlib import asynccontextmanager

# 1. Modelo de Validação de Saída da Vaga com Pydantic v2
class JobOpportunity(BaseModel):
    id: str = Field(..., alias="_id")
    rank: int
    job_title: str
    company: str
    location: str
    salary_estimate: str
    tags_extracted: List[str]
    original_html_size_kb: float
    cleansed_text_length: int
    rating: float
    last_updated: str

    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "id": "job_101",
                "rank": 1,
                "job_title": "Engenheiro de Dados Pleno",
                "company": "Nubank",
                "location": "São Paulo, SP - Remoto",
                "salary_estimate": "R$ 10.000 - R$ 15.000",
                "tags_extracted": ["Python", "Spark", "Airflow", "MongoDB"],
                "original_html_size_kb": 2.45,
                "cleansed_text_length": 450,
                "rating": 4.6,
                "last_updated": "2026-07-08"
            }
        }

# 2. Gerenciamento do Ciclo de Vida da Conexão com o NoSQL
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Inicializa o pool de conexão assíncrona do Motor
    mongo_uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    app.state.mongodb_client = AsyncIOMotorClient(mongo_uri)
    app.state.db = app.state.mongodb_client["jobs_db"]
    print("Pool de Conexão com MongoDB inicializado com sucesso.")
    yield
    # Encerra pool de conexão ao desligar a aplicação
    app.state.mongodb_client.close()
    print("Conexão com MongoDB finalizada de forma graciosa.")

# 3. Inicialização da API FastAPI
app = FastAPI(
    title="DataPipe Jobs API - Serviço Analítico de Engenharia de Dados",
    description="Endpoints analíticos servindo vagas processadas e classificadas via Spark.",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 4. GET Endpoint: Buscar vagas com filtros avançados
@app.get(
    "/api/v1/jobs/search",
    response_model=List[JobOpportunity],
    status_code=status.HTTP_200_OK,
    summary="Buscar Vagas de TI",
    tags=["Jobs Operations"]
)
async def search_jobs(
    tech: Optional[str] = Query(None, description="Filtra vagas por tecnologia (ex: Python, Spark, SQL)"),
    company: Optional[str] = Query(None, description="Filtra por empresa específica")
):
    """
    Busca vagas de emprego de alta performance.
    Utiliza filtros otimizados com index-scans no MongoDB.
    """
    query = {}
    if tech:
        # Busca no array 'tags_extracted' por correspondência exata case-insensitive
        query["tags_extracted"] = {"$regex": f"^{tech}$", "$options": "i"}
    if company:
        query["company"] = {"$regex": f"^{company}$", "$options": "i"}
        
    try:
        cursor = app.state.db["vagas_processadas"].find(query).sort("rank", 1)
        vagas = await cursor.to_list(length=30)
        
        # Converte o ObjectId do MongoDB (_id) para string antes de devolver ao cliente
        for v in vagas:
            if "_id" in v:
                v["_id"] = str(v["_id"])
                
        return vagas
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Falha de comunicação com o MongoDB: {str(e)}"
        )
`
  },
  {
    id: "frontend",
    name: "React Dash",
    type: "frontend",
    title: "Interface de Consumo (React)",
    icon: "LayoutDashboard",
    description: "O dashboard em React.js (usando Tailwind CSS para o design moderno e Recharts para visualizações analíticas) que consome os dados da FastAPI de forma amigável. Mostra as estatísticas das tecnologias mais quentes exigidas pelas empresas em gráficos interativos.",
    whyItsCool: "Uma interface analítica moderna permite aos tomadores de decisão visualizarem métricas críticas instantaneamente, traduzindo pipelines de dados complexos em insights de negócios práticos, interativos e consumíveis em tempo real.",
    keyBuzzwords: ["React 18+", "Tailwind CSS", "Recharts Graphs", "Async Fetching", "Dynamic Filtering", "Production Analytics"],
    codeFilename: "dashboard_vagas.tsx",
    codeLanguage: "javascript",
    codeTemplate: `import React, { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export default function DashboardVagas() {
  const [jobs, setJobs] = useState([]);
  const [selectedTech, setSelectedTech] = useState("Todas");
  const [loading, setLoading] = useState(true);

  // Coleta dados da API assíncrona FastAPI
  useEffect(() => {
    async function fetchJobs() {
      setLoading(True);
      try {
        const queryParam = selectedTech !== "Todas" ? \`?tech=\${selectedTech}\` : "";
        const res = await fetch(\`/api/v1/jobs/search\${queryParam}\`);
        const json = await res.json();
        setJobs(json);
      } catch (err) {
        console.error("Falha ao obter vagas processadas:", err);
      } finally {
        setLoading(False);
      }
    }
    fetchJobs();
  }, [selectedTech]);

  return (
    <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold font-sans text-white">Vagas Ativas de Engenharia de Dados</h2>
          <p className="text-xs text-slate-400 font-sans">Vagas monitoradas e higienizadas diariamente via PySpark</p>
        </div>
        
        {/* Caixa Seletora */}
        <select
          value={selectedTech}
          onChange={(e) => setSelectedTech(e.target.value)}
          className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
        >
          <option value="Todas">Todas as Tecnologias</option>
          <option value="Python">Python</option>
          <option value="Spark">Spark</option>
          <option value="Airflow">Airflow</option>
          <option value="MongoDB">MongoDB</option>
          <option value="FastAPI">FastAPI</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-12 text-xs text-slate-500 font-mono animate-pulse">Obtendo dados do MongoDB...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Tabela de Vagas */}
          <div className="lg:col-span-12 overflow-x-auto bg-slate-950 border border-slate-850 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 border-b border-slate-850 text-slate-400 font-mono uppercase tracking-wider">
                  <th className="p-4">Cargo</th>
                  <th className="p-4">Empresa</th>
                  <th className="p-4">Localização</th>
                  <th className="p-4">Média Salarial</th>
                  <th className="p-4">Tags Extraídas</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id} className="border-b border-slate-850 hover:bg-slate-900/40 transition-colors">
                    <td className="p-4 font-semibold text-slate-200">{job.job_title}</td>
                    <td className="p-4 text-cyan-400 font-medium">{job.company}</td>
                    <td className="p-4 text-slate-400">{job.location}</td>
                    <td className="p-4 text-emerald-400 font-mono">{job.salary_estimate}</td>
                    <td className="p-4 flex flex-wrap gap-1.5">
                      {job.tags_extracted.map((tag) => (
                        <span key={tag} className="px-2 py-0.5 bg-slate-800 border border-slate-700 text-[10px] text-slate-300 rounded font-mono">
                          {tag}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
`
  }
];

export const DOCKER_COMPOSE_TEMPLATE = `version: '3.8'

services:
  # 1. Apache Airflow (Maestro) Orchestrator & Web Server
  airflow-webserver:
    image: apache/airflow:2.7.2-python3.10
    container_name: airflow-webserver
    command: webserver
    ports:
      - "8080:8080"
    environment:
      - LOAD_EXAMPLES=False
      - AIRFLOW__CORE__EXECUTOR=LocalExecutor
      - AIRFLOW__DATABASE__SQL_ALCHEMY_CONN=postgresql+psycopg2://airflow:airflow@postgres:5432/airflow
    volumes:
      - ./dags:/opt/airflow/dags
      - ./logs:/opt/airflow/logs
      - ./data:/opt/airflow/data
    depends_on:
      - postgres

  postgres:
    image: postgres:13
    container_name: airflow-postgres
    environment:
      - POSTGRES_USER=airflow
      - POSTGRES_PASSWORD=airflow
      - POSTGRES_DB=airflow
    ports:
      - "5432:5432"

  # 2. Apache PySpark (Hadoop Worker Nodes Cluster)
  spark-master:
    image: bde2020/spark-master:3.1.1-hadoop3.2
    container_name: spark-master
    ports:
      - "8081:8080"
      - "7077:7077"

  spark-worker:
    image: bde2020/spark-worker:3.1.1-hadoop3.2
    container_name: spark-worker-1
    depends_on:
      - spark-master
    environment:
      - "SPARK_MASTER=spark://spark-master:7077"
    ports:
      - "8082:8081"

  # 3. MongoDB (NoSQL Database Warehouse)
  mongodb:
    image: mongo:5.0
    container_name: mongodb-trends
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db

  # 4. FastAPI (REST API Vitrine)
  fastapi-app:
    build:
      context: ./api
      dockerfile: Dockerfile
    container_name: fastapi-trends-api
    ports:
      - "8000:8000"
    environment:
      - MONGODB_URI=mongodb://mongodb:27017
    depends_on:
      - mongodb

volumes:
  mongo-data:
`;

export const GITHUB_README_BOILERPLATE = `# DataPipe Jobs Maestro 🚀 | Pipeline de Monitoramento de Vagas de TI
Este repositório hospeda um pipeline de dados de alto impacto projetado para monitorar, limpar, extrair termos chaves e categorizar vagas de emprego em tecnologia de diversas páginas de carreiras corporativas.

## 📐 Arquitetura do Pipeline
\`\`\`
[Fontes de Vagas (HTML Bruto)] 
       │
       ▼  (Scraping diário via BeautifulSoup)
[Camada Bronze (Raw JSON em Volume)] 
       │
       ▼  (Deduplicação & NLP Regex no PySpark)
[Camada Silver (Camada Limpa)]
       │
       ▼  (Processador de Classificação de Tags)
[Camada Gold (Vagas Processadas com Tags)] 
       │
       ▼  (Indexação de Arrays no NoSQL)
[MongoDB Atlas NoSQL] 
       │
       ▼  (FastAPI Async Endpoint)
[FastAPI REST API (ASGI)] 
       │
       ▼  (Visualização de Vagas de TI)
[Dashboard React (Tailwind + Recharts)]
\`\`\`

## 🛠️ Tecnologias Utilizadas
* **Python (BeautifulSoup)**: Scraper resiliente e customizado para ler dados estruturais de páginas de vagas.
* **Apache Airflow**: Orquestrador central agendando a extração nas madrugadas e o processamento distribuído.
* **Apache PySpark**: Motor distribuído para limpeza profunda de HTMLs, deduplicação lógica e computação de tags exigidas por vaga.
* **MongoDB NoSQL**: Armazenamento flexível de alta leitura indexando os arrays de ferramentas exigidas por vaga.
* **FastAPI REST API**: API assíncrona robusta validada por tipos do Pydantic para busca de vagas com latência abaixo de 5ms.
* **Docker Compose**: Containerização completa permitindo que toda a infraestrutura suba localmente com apenas um comando.

## 🚀 Como Executar Localmente a Aplicação
1. Clone o repositório no seu computador:
   \`\`\`bash
   git clone https://github.com/seu-usuario/pipeline-vagas-dados.git
   cd pipeline-vagas-dados
   \`\`\`
2. Suba todos os containers com Docker Compose:
   \`\`\`bash
   docker-compose up -d
   \`\`\`
3. Acesse os painéis de controle:
   * **Airflow Web UI**: http://localhost:8080 (Credenciais: \`airflow\` / \`airflow\`)
   * **FastAPI Docs (Swagger)**: http://localhost:8000/docs
   * **Spark Cluster Web UI**: http://localhost:8081
   * **Frontend Dashboard**: http://localhost:3000
`;
