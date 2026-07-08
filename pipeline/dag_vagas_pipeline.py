from datetime import datetime, timedelta
from airflow import DAG
from airflow.operators.python import PythonOperator
from airflow.providers.apache.spark.operators.spark_submit import SparkSubmitOperator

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
    from vagas_scraper import scrape_jobs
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

    # Task 2: Submeter processamento e NLP no PySpark no Cluster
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
            '--input-path', '/opt/airflow/data/bronze/*.json',
            '--output-mongodb', 'mongodb://mongodb-trends:27017/jobs_db.vagas_processadas'
        ]
    )

    # Dependência lógica: Scraper de vagas roda antes de processar com Spark
    run_web_scraper >> run_pyspark_processing
