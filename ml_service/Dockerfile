FROM python:3.10-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/ml_service

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        build-essential \
        libgl1 \
        libglib2.0-0 \
        libgomp1 \
        python3-dev \
    && rm -rf /var/lib/apt/lists/*

COPY ml_service/requirements.txt /app/ml_service/requirements.txt
RUN python -m pip install --no-cache-dir -r /app/ml_service/requirements.txt

COPY ml_service /app/ml_service

EXPOSE 8000

CMD ["uvicorn", "main:app", "--app-dir", "/app/ml_service", "--host", "0.0.0.0", "--port", "8000"]
