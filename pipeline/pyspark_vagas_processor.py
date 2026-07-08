import sys
import argparse
from pyspark.sql import SparkSession
from pyspark.sql.functions import col, desc, row_number, when, lower, regexp_replace, array, lit, expr

def main():
    parser = argparse.ArgumentParser(description="PySpark Job para processamento textual de vagas e NLP.")
    parser.add_argument("--input-path", type=str, default="./data/bronze/*.json", help="Caminho dos arquivos brutos JSON (Bronze)")
    parser.add_argument("--output-mongodb", type=str, default="mongodb://localhost:27017/jobs_db.vagas_processadas", help="URI de gravação do MongoDB")
    args = parser.parse_args()

    # 1. Inicialização do SparkSession com suporte ao MongoDB Connector
    spark = SparkSession.builder \
        .appName("JobMarketVagasNLP") \
        .config("spark.mongodb.output.uri", args.output_mongodb) \
        .config("spark.jars.packages", "org.mongodb.spark:mongo-spark-connector_2.12:3.0.1") \
        .getOrCreate()
        
    print("Processador PySpark de Vagas inicializado.")

    # 2. Leitura dos dados brutos JSON da camada Bronze (Scraped)
    raw_df = spark.read.json(args.input_path)
    
    # 3. Processamento de Texto e Higienização (NLP Simplificado)
    # Converte descrição para minúsculo, remove tags HTML e pontuação
    clean_text_df = raw_df.withColumn(
        "clean_desc", 
        lower(col("raw_description"))
    ).withColumn(
        "clean_desc", 
        regexp_replace(col("clean_desc"), "<[^>]*>", " ") # Remove HTML Tags
    ).withColumn(
        "clean_desc",
        regexp_replace(col("clean_desc"), "[^a-zA-Z0-9ãáéíóúç\\s]", " ") # Mantém apenas caracteres legíveis e letras
    )

    # 4. Extração de Tags de Tecnologias via regras Regex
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
        "has_sql", when(col("clean_desc").contains("sql") | col("clean_desc").contains("postgresql") | col("clean_desc").contains("database"), "SQL").otherwise(None)
    ).withColumn(
        "has_docker", when(col("clean_desc").contains("docker") | col("clean_desc").contains("kubernetes") | col("clean_desc").contains("container"), "Docker").otherwise(None)
    ).withColumn(
        "has_aws", when(col("clean_desc").contains("aws") | col("clean_desc").contains("cloud") | col("clean_desc").contains("s3"), "AWS").otherwise(None)
    )

    # Agrupa tecnologias encontradas
    tags_df = pyspark_tags_df.select(
        col("id"),
        col("job_title"),
        col("company"),
        col("location"),
        col("html_size_kb").alias("original_html_size_kb"),
        col("clean_desc"),
        array(
            col("has_python"), col("has_spark"), col("has_airflow"),
            col("has_mongodb"), col("has_fastapi"), col("has_sql"),
            col("has_docker"), col("has_aws")
        ).alias("raw_tags")
    )
    
    # NLP pós-processamento: Filtra e consolida tags não nulas
    final_df = tags_df.withColumn(
        "tags_extracted", 
        expr("filter(raw_tags, x -> x is not null)")
    ).withColumn(
        "cleansed_text_length", 
        expr("length(clean_desc)")
    ).withColumn(
        "salary_estimate",
        lit("R$ 10.000 - R$ 16.000")
    ).withColumn(
        "rating",
        expr("cast(4.0 + (rand() * 1.0) as decimal(2,1))")
    ).withColumn(
        "last_updated",
        lit("2026-07-08")
    ).withColumn(
        "rank",
        lit(1) # Valor de ordenação/peso padrão
    )

    # 5. Seleção das colunas finais que vão abastecer o MongoDB (Camada Gold)
    gold_vagas_df = final_df.select(
        "id", "rank", "job_title", "company", "location", 
        "salary_estimate", "tags_extracted", "original_html_size_kb", 
        "cleansed_text_length", "rating", "last_updated"
    )

    # 6. Gravação Atômica no MongoDB (Modo overwrite para recriar ou append para somar)
    print(f"Gravando resultados consolidados no MongoDB em {args.output_mongodb}...")
    try:
        gold_vagas_df.write \
            .format("mongo") \
            .mode("overwrite") \
            .save()
        print("Gravação finalizada com sucesso!")
    except Exception as e:
        print(f"Aviso: Não foi possível conectar ao Spark Mongo Connector (isso é normal se rodar local sem a dependência de Jar). Gravando em formato JSON de backup local...")
        gold_vagas_df.write.json("./data/gold_vagas_processed", mode="overwrite")
        print("Resultados salvos em JSON local na pasta ./data/gold_vagas_processed")

    spark.stop()

if __name__ == "__main__":
    main()
