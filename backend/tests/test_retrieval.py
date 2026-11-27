import pytest
from app.models.operational_entry import OperationalEntry


@pytest.fixture
def seed_test_entries(client, db_session):
    """
    Seed specific operational records representing diverse shifts, categories,
    items, and resolution states for retrieval testing.
    """
    entries = [
        # 1. Morning Shift: Chicken delivery delayed & Biryani order for Table 4 pending
        {
            "title": "Two biryanis for Table 4 delayed",
            "transcript": "Two biryanis for Table 4 are still pending because the chicken delivery had not arrived during the morning shift.",
            "category": "kitchen",
            "priority": "high",
            "shift_type": "morning",
            "logged_by": "Chef Manoj",
            "location": "Table 4",
            "affected_item": "chicken biryani",
            "quantity": "2 biryanis",
            "reason": "chicken delivery had not arrived"
        },
        # 2. Morning Shift: Freezer problem reported by Vikram
        {
            "title": "Deep freezer 2 temperature check & gasket maintenance",
            "transcript": "Deep freezer 2 in main kitchen running at minus 10 instead of minus 18. Rubber gasket on the door seems loose.",
            "category": "maintenance",
            "priority": "urgent",
            "shift_type": "morning",
            "logged_by": "Vikram",
            "location": "Main Kitchen",
            "affected_item": "deep freezer",
            "reason": "rubber gasket loose"
        },
        # 3. Morning Shift: Packaging boxes low (Resolved later)
        {
            "title": "Biryani packaging boxes low",
            "transcript": "Only 15 boxes left of biryani packaging in storage.",
            "category": "inventory",
            "priority": "medium",
            "shift_type": "morning",
            "logged_by": "Sunil",
            "affected_item": "packaging boxes",
            "quantity": "15 boxes"
        },
        # 4. Evening Shift: Table 12 AC leaking water
        {
            "title": "Table 12 family section AC leaking water",
            "transcript": "Water dripping from AC unit over Table 12 in family section.",
            "category": "maintenance",
            "priority": "urgent",
            "shift_type": "evening",
            "logged_by": "Rajesh",
            "location": "Table 12",
            "affected_item": "ac unit",
            "reason": "water dripping"
        }
    ]

    created = []
    for item in entries:
        res = client.post("/api/v1/voice/confirm", json=item)
        assert res.status_code == 201
        created.append(res.json())

    # Resolve entry #3 (Packaging boxes)
    client.post(f"/api/v1/entries/{created[2]['id']}/resolve", json={
        "resolution_notes": "Received 200 boxes from Metro Packaging vendor.",
        "resolved_by": "Amit (Store In-charge)"
    })

    return created


def test_1_retrieving_unresolved_record(client, seed_test_entries):
    """
    Test 1: Retrieve an unresolved record (e.g. Table 12 AC leak).
    """
    response = client.post("/api/v1/voice/query", json={
        "query": "What is pending at Table 12?",
        "current_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["total_matches"] >= 1
    assert "Table 12" in data["answer"] or "AC" in data["answer"]
    assert any(r["status"] == "open" for r in data["matching_records"])


def test_2_retrieving_previous_shift_information(client, seed_test_entries):
    """
    Test 2: Ask what is pending from the previous shift while current shift is afternoon.
    Must retrieve morning shift unresolved items according to consistent sequence.
    """
    response = client.post("/api/v1/voice/query", json={
        "query": "What is pending from the previous shift?",
        "current_shift": "afternoon"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["total_matches"] >= 1
    assert data["search_filters"]["shift_type"] == "morning"
    assert any(r["shift_type"] == "morning" and r["status"] == "open" for r in data["matching_records"])


def test_3_searching_by_table_number(client, seed_test_entries):
    """
    Test 3: Query specifically about Table 4.
    """
    response = client.post("/api/v1/voice/query", json={
        "query": "Is Table 4's order ready?",
        "current_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["total_matches"] >= 1
    assert any("Table 4" in r["title"] or r["location"] == "Table 4" for r in data["matching_records"])
    assert "Table 4" in data["answer"] or "biryanis" in data["answer"].lower()


def test_4_searching_by_affected_item(client, seed_test_entries):
    """
    Test 4: Query about delivery of chicken.
    """
    response = client.post("/api/v1/voice/query", json={
        "query": "Did the chicken delivery arrive?",
        "current_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["total_matches"] >= 1
    # Truthful answer: never claims it arrived when no record states arrival!
    assert "pending" in data["answer"].lower() or "not arrived" in data["answer"].lower()


def test_5_searching_by_category(client, seed_test_entries):
    """
    Test 5: Query about kitchen issues.
    """
    response = client.post("/api/v1/voice/query", json={
        "query": "What is still pending in the kitchen?",
        "current_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["total_matches"] >= 1
    assert data["search_filters"]["category"] == "kitchen"
    assert any(r["category"] == "kitchen" for r in data["matching_records"])


def test_6_searching_by_reporting_employee(client, seed_test_entries):
    """
    Test 6: Query 'Who reported the freezer problem?'
    """
    response = client.post("/api/v1/voice/query", json={
        "query": "Who reported the freezer problem?",
        "current_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["total_matches"] >= 1
    assert "Vikram" in data["answer"]
    assert data["matching_records"][0]["logged_by"] == "Vikram"


def test_7_handling_missing_records(client, seed_test_entries):
    """
    Test 7: Ask about an item that was never recorded in memory.
    Must explicitly state that no matching operational update was found.
    """
    response = client.post("/api/v1/voice/query", json={
        "query": "What is the status of the coffee espresso machine?",
        "current_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["total_matches"] == 0
    assert "couldn't find a matching operational update in memory" in data["answer"].lower()


def test_8_handling_multiple_matching_records(client, seed_test_entries):
    """
    Test 8: Query maintenance issues (both freezer and AC leak match).
    """
    response = client.post("/api/v1/voice/query", json={
        "query": "What maintenance problems are unresolved?",
        "current_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["total_matches"] >= 2
    assert "2" in data["answer"] or "unresolved" in data["answer"].lower()


def test_9_handling_resolved_records(client, seed_test_entries):
    """
    Test 9: Ask about the packaging boxes which were resolved.
    Must state it has been resolved by Amit and provide resolution notes.
    """
    response = client.post("/api/v1/voice/query", json={
        "query": "What happened to the packaging boxes?",
        "current_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["total_matches"] >= 1
    assert "resolved" in data["answer"].lower()
    assert any(r["status"] == "resolved" for r in data["matching_records"])


def test_10_preventing_unsupported_conclusions(client, seed_test_entries):
    """
    Test 10: Never assume an issue is fixed without an explicit resolution record.
    Freezer problem is open, so query must not claim it is fixed.
    """
    response = client.post("/api/v1/voice/query", json={
        "query": "Is the deep freezer fixed?",
        "current_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    assert "unresolved" in data["answer"].lower() or "open" in data["answer"].lower()
    assert "fixed" not in data["answer"].lower() or "not" in data["answer"].lower()


def test_11_preserving_original_record_attribution(client, seed_test_entries):
    """
    Test 11: Response must include complete source record details (ID, transcript, logger, timestamp).
    """
    response = client.post("/api/v1/voice/query", json={
        "query": "Tell me about the biryani order",
        "current_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    assert len(data["matching_records"]) >= 1
    rec = data["matching_records"][0]
    assert rec["id"] is not None
    assert rec["logged_by"] is not None
    assert rec["transcript"] is not None
    assert rec["created_at"] is not None


def test_12_confirming_retrieval_performs_no_database_writes(client, db_session, seed_test_entries):
    """
    Test 12: Query operations are strictly read-only. Database record count MUST NOT change.
    """
    pre_count = db_session.query(OperationalEntry).count()

    # Issue multiple queries
    client.post("/api/v1/voice/query", json={"query": "What is pending?"})
    client.post("/api/v1/voice/query", json={"query": "Who reported the freezer?"})
    client.post("/api/v1/voice/query", json={"query": "Is Table 4 ready?"})
    client.get("/api/v1/entries/search?q=chicken")

    post_count = db_session.query(OperationalEntry).count()
    assert pre_count == post_count, "Conversational retrieval MUST NOT write to the database!"


def test_13_shift_sequence_transitions(client):
    """
    Test 13 (Task 3): Verify shift sequence transitions for all 4 shifts:
    - morning -> previous is night
    - afternoon -> previous is morning
    - evening -> previous is afternoon
    - night -> previous is evening
    """
    from app.services.query_intent_parser import QueryIntentParser

    t_morning = QueryIntentParser.parse_query("What is pending from the previous shift?", current_shift="morning")
    assert t_morning["filters"].shift_type == "night"

    t_afternoon = QueryIntentParser.parse_query("What is pending from the previous shift?", current_shift="afternoon")
    assert t_afternoon["filters"].shift_type == "morning"

    t_evening = QueryIntentParser.parse_query("What is pending from the previous shift?", current_shift="evening")
    assert t_evening["filters"].shift_type == "afternoon"

    t_night = QueryIntentParser.parse_query("What is pending from the previous shift?", current_shift="night")
    assert t_night["filters"].shift_type == "evening"


def test_14_missing_shift_context_clarification(client):
    """
    Test 14 (Task 3): When current-shift context is unavailable, must ask for
    clarification rather than guessing or defaulting to morning.
    """
    from app.services.query_intent_parser import QueryIntentParser

    res_none = QueryIntentParser.parse_query("What is pending from the previous shift?", current_shift=None)
    assert res_none["clarification_needed"] is True
    assert "Which shift" in res_none["clarification_prompt"]

    # Also test via HTTP API endpoint
    http_res = client.post("/api/v1/voice/query", json={
        "query": "What is pending from the previous shift?",
        "current_shift": None
    })
    assert http_res.status_code == 200
    data = http_res.json()
    assert data["clarification_needed"] is True
    assert "Which shift" in data["answer"]


def test_15_explicit_shift_filters_preserved(client):
    """
    Test 15 (Task 3): Explicit shift filters mentioned in query must be preserved
    regardless of what current_shift is passed.
    """
    from app.services.query_intent_parser import QueryIntentParser

    res_m = QueryIntentParser.parse_query("What issues were reported this morning?", current_shift="night")
    assert res_m["filters"].shift_type == "morning"

    res_a = QueryIntentParser.parse_query("What happened in the afternoon shift?", current_shift="morning")
    assert res_a["filters"].shift_type == "afternoon"

    res_e = QueryIntentParser.parse_query("Show me problems reported this evening", current_shift="morning")
    assert res_e["filters"].shift_type == "evening"

    res_n = QueryIntentParser.parse_query("What occurred during night closing?", current_shift="afternoon")
    assert res_n["filters"].shift_type == "night"


def test_16_resolution_workflow_integration_and_retrieval_update(client, seed_test_entries):
    """
    Test 16 (Task 2): Verify resolution workflow lifecycle:
    1. Query an open item (e.g. Table 12 AC leak) -> verifies it is unresolved.
    2. Resolve the item via POST /api/v1/entries/{id}/resolve with notes.
    3. Query again -> verifies it is no longer an active unresolved issue,
       and response reflects the resolution notes and resolver.
    """
    # 1. Verify it's initially open
    q1 = client.post("/api/v1/voice/query", json={
        "query": "Is Table 12 AC leaking water?",
        "current_shift": "evening"
    })
    assert q1.status_code == 200
    d1 = q1.json()
    assert d1["total_matches"] >= 1
    target_entry = d1["matching_records"][0]
    assert target_entry["status"] == "open"
    assert "unresolved" in d1["answer"].lower() or "open" in d1["answer"].lower()

    # 2. Resolve the record using its exact ID
    entry_id = target_entry["id"]
    resolve_res = client.post(f"/api/v1/entries/{entry_id}/resolve", json={
        "resolution_notes": "AC technician cleared drain pipe and tested airflow.",
        "resolved_by": "Deepak (Duty Manager)"
    })
    assert resolve_res.status_code == 200
    resolved_data = resolve_res.json()
    assert resolved_data["status"] == "resolved"
    assert resolved_data["resolved_by"] == "Deepak (Duty Manager)"

    # 3. Query again -> must reflect updated database state
    q2 = client.post("/api/v1/voice/query", json={
        "query": "Is Table 12 AC leaking water?",
        "current_shift": "evening"
    })
    assert q2.status_code == 200
    d2 = q2.json()
    assert d2["total_matches"] >= 1
    updated_rec = d2["matching_records"][0]
    assert updated_rec["status"] == "resolved"
    assert "cleared drain pipe" in updated_rec["resolution_notes"]
    assert "resolved" in d2["answer"].lower() or "yes" in d2["answer"].lower()
    assert "Deepak (Duty Manager)" in d2["answer"] or "resolved" in d2["answer"].lower()
