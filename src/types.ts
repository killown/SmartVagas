export interface JobItem {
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

export interface PipelineMetadata {
  last_run_timestamp: string;
  total_records_processed: number;
  duplicates_removed: number;
  nulls_imputed: number; // For jobs: missing values handled in text analysis/salary ranges
  db_indexes_created: string[];
  current_state: string; // 'idle' | 'running' | 'completed'
}

export interface PipelineStatusResponse {
  status: string;
  orchestration: string;
  processing_engine: string;
  database: string;
  metadata: PipelineMetadata;
}

export interface OptimizeResponse {
  output: string;
  error?: string;
  details?: string;
}

export type DatasetType = "data_engineering" | "data_science" | "cloud_infrastructure" | "indeed_custom";

export interface PipelineStep {
  id: string;
  name: string;
  type: "source" | "airflow" | "pyspark" | "mongodb" | "fastapi" | "frontend";
  title: string;
  icon: string;
  description: string;
  whyItsCool: string;
  keyBuzzwords: string[];
  codeFilename: string;
  codeLanguage: "python" | "javascript" | "json" | "dockerfile" | "yaml" | "sql";
  codeTemplate: string;
}
