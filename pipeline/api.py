import os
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
    # Inicializa o pool de conexão assíncrona do Motor para MongoDB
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
    title="SmartVagas REST API - High Performance",
    description="Endpoints de ultra-baixa latência servindo vagas de emprego processadas via cluster PySpark.",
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
    summary="Buscar Vagas de Tecnologia Processadas",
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
        vagas = await cursor.to_list(length=100)
        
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

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api:app", host="0.0.0.0", port=8000, reload=True)
