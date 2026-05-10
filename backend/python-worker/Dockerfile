# scikit-learn>=1.8 requires Python >=3.11
FROM python:3.12-slim

WORKDIR /app

# Install system dependencies required by RDKit and psycopg2
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies first (for layer caching)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code (add final_toxmodel.pkl next to this Dockerfile and rebuild to use the real model)
COPY worker.py model.py train.py inference_extras.py tox21_constants.py ./

CMD ["python", "worker.py"]
