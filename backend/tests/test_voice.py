import pytest
from app.models.operational_entry import OperationalEntry


def test_voice_analyze_without_persistence(client, db_session):
    """
    Stage A (ANALYZE): Must extract structured operational data and return
    a preview WITHOUT creating any record in the database.
    """
    initial_count = db_session.query(OperationalEntry).count()

    spoken_text = "Deep freezer 2 door gasket is loose and temperature is rising urgently need technician"
    payload = {
        "transcript": spoken_text,
        "shift_type": "morning",
        "logged_by": "Vikram",
        "language": "en-IN"
    }

    response = client.post("/api/v1/voice/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()

    # Verify structured extraction
    assert data["category"] == "maintenance"
    assert data["priority"] == "urgent"
    assert data["affected_item"] is not None
    assert "Freezer" in data["affected_item"]
    assert data["original_transcript"] == spoken_text
    assert data["status"] == "open"
    assert data["clarification_needed"] is False

    # CRITICAL: Verify ZERO database records were created during analysis
    post_analyze_count = db_session.query(OperationalEntry).count()
    assert post_analyze_count == initial_count, "Analysis MUST NOT create a database record!"


def test_voice_confirm_persists_record(client, db_session):
    """
    Stage B (CONFIRM): Explicit confirmation persists the operational record in SQLite.
    Verifies original transcript preservation and all extracted fields.
    """
    initial_count = db_session.query(OperationalEntry).count()

    confirm_payload = {
        "title": "Deep Freezer 2 gasket loose",
        "transcript": "Deep freezer 2 door gasket is loose and temperature is rising urgently need technician",
        "category": "maintenance",
        "priority": "urgent",
        "location": "Main Kitchen",
        "affected_item": "Deep Freezer 2 Gasket",
        "quantity": "1 unit",
        "reason": "gasket loose, temperature rising",
        "responsible_person": "Technician",
        "shift_type": "morning",
        "logged_by": "Vikram"
    }

    response = client.post("/api/v1/voice/confirm", json=confirm_payload)
    assert response.status_code == 201
    created_entry = response.json()

    assert created_entry["id"] is not None
    assert created_entry["title"] == confirm_payload["title"]
    assert created_entry["transcript"] == confirm_payload["transcript"] # 100% transcript preserved
    assert created_entry["category"] == "maintenance"
    assert created_entry["priority"] == "urgent"
    assert created_entry["location"] == "Main Kitchen"
    assert created_entry["status"] == "open"

    # Verify record exists in DB
    post_count = db_session.query(OperationalEntry).count()
    assert post_count == initial_count + 1

    db_entry = db_session.query(OperationalEntry).filter(OperationalEntry.id == created_entry["id"]).first()
    assert db_entry is not None
    assert db_entry.transcript == confirm_payload["transcript"]


def test_voice_preserves_original_transcript(client):
    """
    Verify exact original transcript is preserved regardless of punctuation or casing.
    """
    raw_text = "biryani packaging 200 boxes delivered by metro packaging vendor at 3 PM today"
    payload = {
        "transcript": raw_text,
        "shift_type": "evening",
        "logged_by": "Amit"
    }
    response = client.post("/api/v1/voice/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["original_transcript"] == raw_text
    assert data["category"] == "inventory"


def test_voice_missing_information_never_fabricated(client):
    """
    Verify that when information (location, quantity, responsible person) is NOT spoken,
    the parser sets them to None rather than guessing or fabricating.
    """
    spoken_text = "Exhaust chimney needs degreasing soon"
    payload = {
        "transcript": spoken_text,
        "shift_type": "morning"
    }
    response = client.post("/api/v1/voice/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["category"] == "kitchen"
    # Never fabricate missing details
    assert data["location"] is None
    assert data["quantity"] is None
    assert data["responsible_person"] is None


def test_voice_ambiguous_input_flags_clarification(client):
    """
    When input contains ambiguous cues (e.g. 'a table' instead of a specific table number),
    the system must flag clarification_needed=True and provide a clarification prompt.
    """
    ambiguous_text = "Guest spilled water over a table and waiter is attending"
    payload = {
        "transcript": ambiguous_text,
        "shift_type": "evening"
    }
    response = client.post("/api/v1/voice/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["clarification_needed"] is True
    assert data["clarification_prompt"] is not None
    assert "table" in data["clarification_prompt"].lower()
    # Ambiguous location is not guessed as a random table
    assert data["location"] is None


def test_voice_invalid_empty_input(client):
    """
    Empty or whitespace-only speech input must be rejected with 400.
    """
    response_empty = client.post("/api/v1/voice/analyze", json={"transcript": ""})
    assert response_empty.status_code == 400
    assert "empty" in response_empty.json()["detail"].lower()

    response_spaces = client.post("/api/v1/voice/analyze", json={"transcript": "   \n\t  "})
    assert response_spaces.status_code == 400

    response_confirm_empty = client.post("/api/v1/voice/confirm", json={
        "title": "Some title",
        "transcript": "",
        "category": "kitchen",
        "priority": "low"
    })
    assert response_confirm_empty.status_code == 400


def test_voice_hindi_vocabulary_extraction(client):
    """
    Verify that Hindi/Hinglish terms are accurately categorized.
    """
    hindi_text = "Tamatar aur pyaz ka stock khatam ho gaya hai turant mangwana padega"
    payload = {
        "transcript": hindi_text,
        "shift_type": "morning",
        "language": "hi-IN"
    }
    response = client.post("/api/v1/voice/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["category"] == "inventory"
    assert data["priority"] == "urgent"
    assert "tamatar" in data["detected_keywords"] or "pyaz" in data["detected_keywords"] or "khatam" in data["detected_keywords"]


def test_voice_telugu_vocabulary_extraction(client):
    """
    Verify that Telugu terms are accurately categorized.
    """
    telugu_text = "Table 4 daggara gas poyyi pani cheyadam ledu urgent ga chudandi"
    payload = {
        "transcript": telugu_text,
        "shift_type": "morning",
        "language": "te-IN"
    }
    response = client.post("/api/v1/voice/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["category"] in ["kitchen", "maintenance"]
    assert data["priority"] == "urgent"
    assert data["location"] == "Table 4"


def test_legacy_process_endpoint_backward_compatibility(client, db_session):
    """
    Verify backward compatibility of POST /api/v1/voice/process.
    When auto_commit is False, creates zero DB records.
    When auto_commit is True, creates a record.
    """
    initial_count = db_session.query(OperationalEntry).count()

    res_no_commit = client.post("/api/v1/voice/process", json={
        "transcript": "Checking stock of curd and milk in pantry",
        "auto_commit": False
    })
    assert res_no_commit.status_code == 200
    assert res_no_commit.json()["auto_committed"] is False
    assert res_no_commit.json()["entry"] is None
    assert db_session.query(OperationalEntry).count() == initial_count

    res_commit = client.post("/api/v1/voice/process", json={
        "transcript": "Card machine battery dead at billing counter",
        "auto_commit": True
    })
    assert res_commit.status_code == 200
    assert res_commit.json()["auto_committed"] is True
    assert res_commit.json()["entry"] is not None
    assert db_session.query(OperationalEntry).count() == initial_count + 1


def test_voice_gas_burner_reason_and_word_boundaries(client):
    """
    Regression: 'gas' must not be stripped into 'as ...' by reason extraction,
    and 'gas burner' + 'flame low' must be cleanly extracted.
    """
    res = client.post("/api/v1/voice/analyze", json={
        "transcript": "Table 3 gas burner flame low during dinner prep",
        "shift_type": "evening"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["location"] == "Table 3"
    assert data["affected_item"] == "Gas Burner"
    assert data["reason"] == "flame low"
    assert not (data["reason"] or "").startswith("as ")


def test_voice_espresso_machine_word_boundary_no_ac_false_match(client):
    """
    Regression: 'machine' must not match substring 'ac', and espresso machine
    steam wand + leaking pressure must be extracted accurately.
    """
    res = client.post("/api/v1/voice/analyze", json={
        "transcript": "Table 9 espresso machine steam wand leaking pressure during dinner prep",
        "shift_type": "evening"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["location"] == "Table 9"
    assert data["affected_item"] != "Ac"
    assert "Espresso Machine" in data["affected_item"]
    assert data["reason"] == "leaking pressure"


def test_voice_reason_because_boundary_preserves_words(client):
    """
    Regression: words ending in 'as' (e.g. 'has', 'gas', 'was') must not trigger
    'as <reason>' extraction, while explicit 'as <reason>' / 'because <reason>' still work.
    """
    res_has = client.post("/api/v1/voice/analyze", json={
        "transcript": "Table 2 has a broken chair",
        "shift_type": "morning"
    })
    assert res_has.status_code == 200
    assert res_has.json()["reason"] == "broken"

    res_because = client.post("/api/v1/voice/analyze", json={
        "transcript": "Fryer stopped working because thermostat failed",
        "shift_type": "morning"
    })
    assert res_because.status_code == 200
    assert "because thermostat failed" in res_because.json()["reason"]
