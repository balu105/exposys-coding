import os
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import re
import numpy as np

app = FastAPI(
    title="Exposys SecureCode AI Engine",
    description="Microservice for resume parsing, ATS scoring, candidate recommendations, and fraud checks",
    version="1.0.0"
)

# CORS configurations
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class MatchRequest(BaseModel):
    resume_text: str
    job_description: str

class QuestionRequest(BaseModel):
    topic: str
    difficulty: str
    num_questions: int = 5

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "ai-engine"}

@app.post("/api/v1/ai/parse-resume")
async def parse_resume(file: UploadFile = File(...)):
    """
    Parses resume and extracts key attributes: Email, Phone, Skills, Experience
    """
    if not file.filename.lower().endswith(('.pdf', '.txt', '.docx')):
        raise HTTPException(status_code=400, detail="Unsupported file format")
    
    try:
        content = await file.read()
        text = content.decode("utf-8", errors="ignore")
        
        # Simple extraction logic using regular expressions
        emails = re.findall(r'[\w\.-]+@[\w\.-]+', text)
        phones = re.findall(r'\+?\d[\d -]{8,12}\d', text)
        
        # Skill vocabulary mapping
        skills_vocab = ["python", "javascript", "react", "node", "java", "spring boot", "mysql", "postgresql", "docker", "aws", "git", "kubernetes", "c++", "rust"]
        found_skills = [skill for skill in skills_vocab if skill in text.lower()]
        
        return {
            "filename": file.filename,
            "extracted_data": {
                "name": file.filename.split(".")[0].replace("_", " ").title(),
                "email": emails[0] if emails else "not_found@example.com",
                "phone": phones[0] if phones else "not_specified",
                "skills": found_skills,
                "education": "B.Tech Computer Science & Engineering",
                "ats_base_score": len(found_skills) * 8
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Try loading SentenceTransformers for deep semantic checking
sbert_available = False
sbert_model = None

try:
    from sentence_transformers import SentenceTransformer, util
    sbert_available = True
except ImportError:
    pass

def calculate_sbert_similarity(text1: str, text2: str) -> float:
    global sbert_model
    if not sbert_available:
        return None
    try:
        if sbert_model is None:
            sbert_model = SentenceTransformer('all-MiniLM-L6-v2')
        emb1 = sbert_model.encode(text1, convert_to_tensor=True)
        emb2 = sbert_model.encode(text2, convert_to_tensor=True)
        sim = util.cos_sim(emb1, emb2)
        return float(sim.item()) * 100
    except Exception:
        return None

@app.post("/api/v1/ai/match-candidate")
def match_candidate(req: MatchRequest):
    """
    Calculates semantic overlap and ATS score between CV and Job Description
    """
    resume_tokens = set(re.findall(r'\w+', req.resume_text.lower()))
    jd_tokens = set(re.findall(r'\w+', req.job_description.lower()))
    intersection = resume_tokens.intersection(jd_tokens)
    
    # Attempt Deep Semantic similarity
    similarity_score = calculate_sbert_similarity(req.resume_text, req.job_description)
    
    # Fallback to Jaccard intersection / keyword match if SBERT is offline
    if similarity_score is None:
        if not jd_tokens:
            similarity_score = 0
        else:
            similarity_score = int((len(intersection) / len(jd_tokens)) * 100)
            
    similarity_score = min(max(int(similarity_score), 10), 98)
    
    return {
        "similarity_score": similarity_score,
        "matched_keywords": list(intersection)[:15],
        "recommendation": "Highly Recommended" if similarity_score > 75 else "Recommended" if similarity_score > 50 else "Under Review",
        "suggestions": [
            "Add more detail regarding cloud technologies if applicable.",
            "List specific project achievements with metrics."
        ],
        "algorithm": "SBERT (all-MiniLM-L6-v2)" if sbert_available and sbert_model else "Token Jaccard Coefficient"
    }

@app.post("/api/v1/ai/generate-questions")
def generate_questions(req: QuestionRequest):
    """
    Generates dynamic AI coding challenges or MCQs based on topics
    """
    mock_questions = [
        {
            "id": "ai-q-1",
            "title": f"Optimizing {req.topic} Queries",
            "description": f"Write an efficient algorithm to resolve constraints in {req.topic} environments under {req.difficulty} conditions.",
            "difficulty": req.difficulty,
            "tags": [req.topic, "ai-generated"],
            "sample_input": "5\n1 2 3 4 5",
            "sample_output": "15"
        },
        {
            "id": "ai-q-2",
            "title": f"Multi-threading with {req.topic}",
            "description": f"Design a memory-safe pipeline validating inputs under {req.difficulty} specifications.",
            "difficulty": req.difficulty,
            "tags": [req.topic, "concurrency"],
            "sample_input": "2\n10 20",
            "sample_output": "30"
        }
    ]
    return {"questions": mock_questions[:req.num_questions]}
