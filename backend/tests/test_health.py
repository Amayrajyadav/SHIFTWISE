def test_root_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "SHIFTWISE" in data["service"]


def test_api_v1_health(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"
    assert "version" in data


def test_readiness_probe(client):
    response = client.get("/api/v1/health/ready")
    assert response.status_code == 200
    assert response.json()["status"] == "ready"


def test_health_sanitizes_database_exception(client, db_session, monkeypatch):
    def broken_execute(*args, **kwargs):
        raise RuntimeError("sqlite3.OperationalError: secret internal file path /var/lib/db")

    monkeypatch.setattr(db_session, "execute", broken_execute)
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "degraded"
    assert data["database"] == "unavailable"
    assert "secret internal" not in data["database"]
    assert "OperationalError" not in data["database"]
