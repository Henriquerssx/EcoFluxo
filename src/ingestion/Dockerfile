# ==============================================================================
# PROJETO: EcoFluxo - HydroVolt | Parceria JLL
# Dockerfile do Serviço de Ingestão MQTT -> Supabase
# ==============================================================================

FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Instala dependências antes de copiar o código para aproveitar cache de camadas
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py .

# Executa com usuário não-root por segurança
RUN useradd --create-home appuser
USER appuser

CMD ["python", "app.py"]
