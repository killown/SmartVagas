# SmartVagas 🚀
<img width="1360" height="785" alt="image" src="https://github.com/user-attachments/assets/ab49cec9-59fd-413a-ad1e-3f986f449c7c" />

> **Sistema Integrado de Observabilidade, Pipeline de Dados de Alta Performance e Inteligência de Mercado para Engenharia de Dados.**

O **SmartVagas** é uma plataforma de nível empresarial (*Enterprise Ready*) projetada para automatizar o ciclo completo de ingestão, processamento distribuído, armazenamento, disponibilização e análise inteligente de vagas de tecnologia do mercado global.

A arquitetura foi desenhada seguindo os padrões mais modernos de engenharia de dados, combinando orquestração resiliente, processamento de linguagem natural (NLP) distribuído e inteligência artificial generativa para extração de insights arquiteturais de altíssimo valor.

---

## 🏗️ Arquitetura de Referência do Pipeline

O fluxo de dados do sistema funciona em um pipeline robusto e unidirecional de baixa latência:

```
[Web Scraper (BS4)] ──(Ingestão)──> [Apache Airflow] ──(Orquestração)──> [PySpark NLP]
                                                                               │
[React Frontend] <──(Visualização)── [FastAPI API] <──(Serviço)── [Banco de Dados Analítico]
       │
       └──> [Gemini IA] ──(Análise de Alinhamento e Fit Técnico de Sistemas)
```

1. **Ingestão & Scraping**: Scripts Python utilizando BeautifulSoup de alto desempenho realizam a raspagem de dados estruturados e semi-estruturados das plataformas de vagas.
2. **Orquestração de Tarefas (Apache Airflow)**: Controla a execução diária através de DAGs resilientes que gerenciam logs, retentativas automáticas, dependências de tarefas e políticas de alertas.
3. **Processamento e NLP (PySpark)**: Um cluster Spark lê os dados brutos e executa pipelines de limpeza, tokenização, remoção de stopwords e classificação baseada em Processamento de Linguagem Natural distribuído para extrair tecnologias e palavras-chave.
4. **Persistência de Dados (NoSQL/Document DB)**: Armazenamento analítico otimizado para leituras pesadas, guardando os documentos de vagas catalogados e estruturados com esquemas altamente flexíveis.
5. **Serviço de Entrega (FastAPI)**: Camada assíncrona REST construída sobre Pydantic e ASGI de alta performance, servindo as vagas processadas com tempos de resposta de sub-5ms.
6. **Visualização Analítica (React & Recharts)**: Dashboard moderno e reativo de observabilidade operacional do mercado e tendências de tecnologia em tempo real.
7. **Engine de Inteligência (Gemini IA)**: Mapeamento avançado entre as vagas capturadas e os gargalos arquiteturais da infraestrutura para gerar relatórios consultivos automáticos de engenharia e otimização.

---

## 🛠️ Stack Tecnológica

* **Linguagem**: Python 3.10+ / TypeScript 5.x
* **Orquestrador**: Apache Airflow 2.7 (orquestração baseada em DAGs)
* **Processador de Big Data**: Apache Spark 3.4+ (PySpark SQL & MLlib)
* **Banco de Dados**: Armazenamento NoSQL Orientado a Documentos (Pronto para Produção)
* **Framework de API**: FastAPI (ASGI assíncrono com Pydantic)
* **Interface**: React 18+ com Tailwind CSS e Recharts
* **Inteligência Artificial**: Google Gemini API via SDK `@google/genai` oficial

---

## 🚀 Como Executar Localmente

### Pré-requisitos
* Docker e Docker Compose instalados.
* Node.js v18 ou superior instalado.
* Chave de API do Google Gemini (para recursos de IA).

### 1. Clonar e Configurar o Ambiente
Crie um arquivo `.env` na raiz do projeto (use o `.env.example` como base):
```env
GEMINI_API_KEY=sua_chave_aqui
NODE_ENV=production
```

### 2. Inicializar a Infraestrutura (Docker Compose)
Suba todo o ecossistema local contendo o Airflow, o Cluster Spark e o Banco de Dados com apenas um comando:
```bash
docker-compose up -d --build
```

### 3. Executar o Servidor de Desenvolvimento Frontend & API Proxy
Instale as dependências e execute o ambiente local integrado:
```bash
# Instalar dependências
npm install

# Executar servidor backend + frontend
npm run dev
```
O frontend estará acessível em `http://localhost:3000`.

---

## 🐳 Detalhamento da Infraestrutura Dockerizada

### Apache Airflow (Orquestrador)
A DAG `dag_vagas_pipeline.py` controla as seguintes etapas:
* **`check_api_status`**: Valida a disponibilidade dos serviços antes de iniciar.
* **`run_scraper`**: Dispara a coleta paralela de vagas.
* **`run_pyspark_job`**: Executa o processamento textual do Spark no cluster.
* **`notify_status`**: Envia relatórios operacionais para canais integrados de monitoramento em caso de sucesso ou falha técnica.

### Cluster PySpark
O cluster possui um nó master e dois workers rodando sobre imagens Docker otimizadas. O job de NLP analisa descrições textuais complexas, extraindo e ranqueando as tags tecnológicas usando algoritmos distribuídos.

---

## 🔌 API de Produção (FastAPI)

A API fornece endpoints otimizados de alta concorrência:

* `GET /api/health` — Status de saúde operacional do sistema.
* `GET /api/jobs` — Retorna todas as vagas catalogadas e classificadas com paginação e filtros dinâmicos.
* `GET /api/jobs/search?q={query}` — Busca de vagas por tecnologias em texto completo.
* `POST /api/gemini/optimize` — API assíncrona integrada com IA para analisar gargalos operacionais da infraestrutura e prescrever melhorias.

---

## 📈 Recomendações de Produção e Otimização

1. **Particionamento no Spark**: Garanta o particionamento das descrições brutas por `data_ingestao` para evitar gargalos de *shuffling* na rede durante a fase de NLP distribuído.
2. **Uso de Índices NoSQL**: Crie índices compostos nos campos `tags_extracted` e `salary_numeric` para permitir agregação rápida de dados no painel corporativo.
3. **Escalabilidade do Airflow**: Utilize o executor `CeleryExecutor` ou `KubernetesExecutor` em ambientes reais de produção para distribuir as cargas de scraping e carga em pods elásticos independentes.
