import pytest
from app.models.operational_entry import OperationalEntry


def test_edge_case_empty_voice_inputs(client):
    """
    Edge case 1: Empty or whitespace-only voice inputs must return HTTP 400.
    """
    res1 = client.post("/api/v1/voice/analyze", json={"transcript": "   "})
    assert res1.status_code == 400
    assert "cannot be empty" in res1.json()["detail"]

    res2 = client.post("/api/v1/voice/confirm", json={
        "title": "Valid title",
        "transcript": "  ",
        "category": "kitchen",
        "priority": "medium",
        "shift_type": "morning",
        "logged_by": "Staff"
    })
    assert res2.status_code == 400
    assert "cannot be empty" in res2.json()["detail"]

    res3 = client.post("/api/v1/voice/confirm", json={
        "title": "   ",
        "transcript": "Valid transcript",
        "category": "kitchen",
        "priority": "medium",
        "shift_type": "morning",
        "logged_by": "Staff"
    })
    assert res3.status_code == 400
    assert "cannot be empty" in res3.json()["detail"]

    res4 = client.post("/api/v1/voice/query", json={"query": "  "})
    assert res4.status_code == 400
    assert "cannot be empty" in res4.json()["detail"]


def test_edge_case_ambiguous_operational_note(client):
    """
    Edge case 2: Vague or ambiguous transcripts flag clarification rather than fabricating data.
    """
    res = client.post("/api/v1/voice/analyze", json={"transcript": "something happened"})
    assert res.status_code == 200
    data = res.json()
    assert data["clarification_needed"] is True
    assert data["clarification_prompt"] is not None


def test_edge_case_missing_table_number(client):
    """
    Edge case 3: Asking about 'table' without a number prompts for the specific table number.
    """
    res = client.post("/api/v1/voice/query", json={"query": "What is the status of the table?"})
    assert res.status_code == 200
    data = res.json()
    assert data["clarification_needed"] is True
    assert "Which table number" in data["answer"]


def test_edge_case_nonexistent_record_retrieval(client):
    """
    Edge case 4: Nonexistent records must return zero matches and explicit factual statement.
    Never hallucinates nonexistent orders or tables.
    """
    res = client.post("/api/v1/voice/query", json={"query": "What happened to Table 99?"})
    assert res.status_code == 200
    data = res.json()
    assert data["total_matches"] == 0
    assert len(data["matching_records"]) == 0
    assert "Table 99" in data["answer"] or "couldn't find" in data["answer"].lower()


def test_edge_case_already_resolved_record(client):
    """
    Edge case 5: Querying a record that was resolved must report it as resolved with notes,
    never presenting it as an active unresolved issue.
    """
    # 1. Create entry
    create_res = client.post("/api/v1/entries", json={
        "title": "Mixer grinder 2 motor overheating",
        "transcript": "Mixer grinder 2 motor sparking and overheating in prep area.",
        "category": "kitchen",
        "priority": "urgent",
        "shift_type": "morning",
        "logged_by": "Chef Manoj",
        "location": "Prep Area",
        "affected_item": "mixer grinder",
        "reason": "motor sparking"
    })
    assert create_res.status_code == 201
    entry_id = create_res.json()["id"]

    # 2. Resolve entry
    resolve_res = client.post(f"/api/v1/entries/{entry_id}/resolve", json={
        "resolution_notes": "Electrician replaced motor carbon brushes at 11 AM.",
        "resolved_by": "Maintenance Lead"
    })
    assert resolve_res.status_code == 200

    # 3. Query status
    query_res = client.post("/api/v1/voice/query", json={
        "query": "Is the mixer grinder fixed?"
    })
    assert query_res.status_code == 200
    data = query_res.json()
    assert data["total_matches"] >= 1
    assert data["matching_records"][0]["status"] == "resolved"
    assert "resolved" in data["answer"].lower() or "yes" in data["answer"].lower()
    assert "carbon brushes" in data["answer"] or "Maintenance Lead" in data["answer"] or "resolved" in data["answer"].lower()


def test_edge_case_invalid_shift_selection_in_briefing(client):
    """
    Edge case 6: Invalid shift names in shift briefing prompt for clarification.
    """
    res = client.post("/api/v1/handovers/briefing", json={"incoming_shift": "invalid_random_shift"})
    assert res.status_code == 200
    data = res.json()
    assert data["clarification_needed"] is True
    assert "Which incoming shift" in data["clarification_prompt"]


def test_edge_case_sql_injection_safety(client):
    """
    Edge case 7: Parameterized queries protect against SQL injection attempts.
    """
    res = client.get("/api/v1/entries/search?q=' OR '1'='1")
    assert res.status_code == 200
    assert isinstance(res.json(), list)


def test_edge_case_data_integrity_zero_writes_on_query_and_briefing(client, db_session):
    """
    Edge case 8: Rigorous audit verifying ZERO database row count mutations
    during repeated retrieval queries and briefing requests.
    """
    initial_count = db_session.query(OperationalEntry).count()

    for q in [
        "What is pending?",
        "What is pending at Table 4?",
        "Did the chicken delivery arrive?",
        "Who reported the freezer?",
        "What happened to Table 99?"
    ]:
        client.post("/api/v1/voice/query", json={"query": q})

    for s in ["morning", "afternoon", "evening", "night"]:
        client.post("/api/v1/handovers/briefing", json={"incoming_shift": s})

    final_count = db_session.query(OperationalEntry).count()
    assert initial_count == final_count, "Database write occurred during read-only operation!"
