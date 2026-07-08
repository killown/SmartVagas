# 🐍 SmartVagas - Arquitetura de Produção 100% Python

Se você odeia TypeScript e quer focar estritamente no que importa (engenharia de dados, orquestração e modelagem com Python), esta pasta contém o ecossistema completo para você rodar, modificar e estender no seu dia a dia profissional, completamente isolado do frontend.

---

## 📂 Estrutura dos Arquivos Python

Esta pasta contém scripts de nível de produção com tratamento de erros, parâmetros configuráveis e tipagem estrita:

1. **`vagas_scraper.py`**: Web Scraper com BeautifulSoup que simula ou extrai o HTML estruturado e salva os dados brutos como JSON semi-estruturado na pasta `./data/bronze/` (Camada Bronze).
2. **`pyspark_vagas_processor.py`**: Job de processamento distribuído PySpark. Ele lê os arquivos JSON da camada Bronze, higieniza o texto bruto, extrai as tags de interesse e grava os resultados normalizados no banco de dados NoSQL (Camada Gold).
3. **`dag_vagas_pipeline.py`**: DAG de orquestração do Apache Airflow que agenda o scraper para a madrugada e encadeia o processamento distribuído do Spark de forma sequencial com retentativas e logs detalhados.
4. **`api.py`**: API assíncrona robusta utilizando **FastAPI** que conecta ao banco NoSQL via driver assíncrono **Motor** e serve os dados processados em sub-5ms usando validação de esquemas Pydantic v2.
5. **`requirements.txt`**: Todas as dependências necessárias para rodar o pipeline Python nativamente.
6. **`docker-compose.yml`**: Orquestração completa de containers contendo o Apache Airflow (Scheduler e Webserver), o cluster distribuído Apache Spark (Master e Workers), o banco NoSQL de alta performance MongoDB e o microsserviço FastAPI.

---

## 🚀 Como Executar em Produção Localmente (Sem TypeScript!)

### Passo 1: Subir a Infraestrutura com Docker Compose
Para subir todo o ecossistema (Spark, Airflow, MongoDB e FastAPI), basta rodar:
```bash
docker-compose up -d --build
```

Isso inicializará os seguintes serviços:
- **FastAPI API**: `http://localhost:8000`
- **Apache Airflow Panel**: `http://localhost:8085` (User: `airflow` / Senha: `airflow`)
- **Apache Spark Master UI**: `http://localhost:8080`
- **MongoDB NoSQL Connection**: `mongodb://localhost:27017`

---

## 🛠️ Executando Scripts Nativamente Passo a Passo

Caso prefira rodar os scripts sem Docker durante a fase de desenvolvimento local:

### 1. Criar um Ambiente Virtual e Instalar Dependências
```bash
python -m venv venv
source venv/bin/activate  # No Windows use: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Rodar o Web Scraper (Gera a Camada Bronze)
```bash
python vagas_scraper.py
```
Isso criará o arquivo bruto contendo os dados limpos das vagas em `./data/bronze/vagas_raw_YYYYMMDD.json`.

### 3. Executar o Job PySpark (Cria a Camada Gold e Salva no MongoDB)
Certifique-se de ter o Java 8/11 e Spark configurados localmente para execução nativa, ou simplesmente rode o processador de dados:
```bash
python pyspark_vagas_processor.py --input-path "./data/bronze/*.json" --output-mongodb "mongodb://localhost:27017/jobs_db.vagas_processadas"
```

### 4. Iniciar a API FastAPI
```bash
export MONGODB_URI="mongodb://localhost:27017"
python api.py
```
A API estará de pé em `http://localhost:8000`. Você pode conferir a documentação swagger interativa autogerada no navegador através de:
`http://localhost:8000/docs`
