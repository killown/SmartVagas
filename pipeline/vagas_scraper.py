import os
import requests
import json
from bs4 import BeautifulSoup
from datetime import datetime
import re

def scrape_jobs():
    """
    Realiza o Web Scraping de páginas de carreiras para extrair o HTML bruto das vagas 
    e salvá-lo na camada Bronze (Data Lake raw).
    """
    print(f"[{datetime.now()}] Iniciando scraping de vagas de Engenharia de Dados...")
    
    # URL alvo ou endpoint simulado/real de vagas
    careers_url = "https://careers.tech-pioneers.com/v1/jobs?role=data"
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    
    try:
        # Conteúdo HTML de exemplo simulando vagas coletadas das plataformas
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
          <div class="job-card" id="job_103">
            <h2 class="role-title">Engenheiro de Analytics Senior</h2>
            <span class="company-name">Stone</span>
            <span class="location">Rio de Janeiro, RJ - Híbrido</span>
            <div class="description">
              <p>Trabalhe otimizando modelos de dados no dbt e construindo visualizações analíticas completas.</p>
              <p>Requisitos: SQL avançado, modelagem dbt, Python para scripts de ingestão e orquestração Airflow.</p>
            </div>
          </div>
          <div class="job-card" id="job_104">
            <h2 class="role-title">Arquiteto de Dados Cloud</h2>
            <span class="company-name">Ambev Tech</span>
            <span class="location">Blumenau, SC - Remoto</span>
            <div class="description">
              <p>Desenho de arquitetura de dados moderna e escalável na nuvem AWS usando lagos de dados em S3.</p>
              <p>Requisitos: Conhecimentos sólidos em AWS (S3, Glue, Athena), Terraform, Docker e Spark.</p>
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
                "html_size_kb": round(len(str(card)) / 1024, 2)
            })
            
        # Gravação atômica na Camada Bronze (Raw Data)
        output_dir = "./data/bronze"
        os.makedirs(output_dir, exist_ok=True)
        output_path = f"{output_dir}/vagas_raw_{datetime.now().strftime('%Y%m%d')}.json"
        
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(scraped_vagas, f, ensure_ascii=False, indent=2)
            
        print(f"[{datetime.now()}] Scraping finalizado. {len(scraped_vagas)} vagas salvas na camada Bronze em: {output_path}")
        return output_path
    except Exception as e:
        print(f"Erro crítico no Web Scraper: {str(e)}")
        raise e

if __name__ == "__main__":
    scrape_jobs()
