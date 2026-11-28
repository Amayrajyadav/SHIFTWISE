import pytest
from app.models.operational_entry import OperationalEntry


@pytest.fixture
def seed_briefing_entries(client):
    """
    Seeds a representative set of restaurant operational records across shifts, priorities, and categories.
    """
    entries = [
        # 1. Urgent equipment issue in Morning shift
        {
            "title": "Deep freezer 2 rubber gasket loose",
            "transcript": "Deep freezer 2 rubber gasket loose in main kitchen, temperature rising to -5 degrees.",
            "category": "kitchen",
            "priority": "urgent",
            "shift_type": "morning",
            "logged_by": "Chef Manoj",
            "location": "Main Kitchen",
            "affected_item": "deep freezer",
            "reason": "rubber gasket loose"
        },
        # 2. Delayed order at Table 4 in Morning shift
        {
            "title": "Two biryanis for Table 4 delayed",
            "transcript": "Two chicken biryanis for Table 4 delayed because poultry delivery arrived late.",
            "category": "kitchen",
            "priority": "high",
            "shift_type": "morning",
            "logged_by": "Captain Ramesh",
            "location": "Table 4",
            "affected_item": "chicken biryani",
            "reason": "poultry delivery late"
        },
        # 3. Supplier packaging shortage in Morning shift
        {
            "title": "Biryani packaging boxes stockout alert",
            "transcript": "Only 15 delivery boxes left in inventory, vendor shipment pending.",
            "category": "inventory",
            "priority": "medium",
            "shift_type": "morning",
            "logged_by": "Sunil (Store In-charge)",
            "affected_item": "packaging boxes",
            "quantity": "15 boxes"
        },
        # 4. Front of house POS printer failure in Afternoon shift
        {
            "title": "Billing counter POS printer paper jam and offline",
            "transcript": "POS printer 1 at front billing counter is jamming thermal rolls.",
            "category": "front_of_house",
            "priority": "high",
            "shift_type": "afternoon",
            "logged_by": "Cashier Pooja",
            "location": "Counter",
            "affected_item": "pos printer"
        },
        # 5. Night shift legacy issue carried forward
        {
            "title": "Family section AC unit 3 water dripping",
            "transcript": "Water dripping from AC unit 3 over table 12 in family section.",
            "category": "maintenance",
            "priority": "medium",
            "shift_type": "night",
            "logged_by": "Night Supervisor Deepak",
            "location": "Family Section",
            "affected_item": "ac unit"
        }
    ]

    created = []
    for item in entries:
        res = client.post("/api/v1/entries", json=item)
        assert res.status_code == 201
        created.append(res.json())

    return created


def test_1_generating_briefing_with_unresolved_records(client, seed_briefing_entries):
    """
    Test 1: Generate briefing for incoming evening shift with unresolved records.
    """
    response = client.post("/api/v1/handovers/briefing", json={
        "incoming_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()

    assert data["incoming_shift"] == "evening"
    assert data["previous_shift"] == "afternoon"
    assert data["total_unresolved_count"] == 5
    assert data["high_priority_count"] >= 2
    assert len(data["all_unresolved"]) == 5
    assert len(data["spoken_summary"]) > 20
    assert "briefing for the incoming evening shift" in data["spoken_summary"].lower()


def test_2_empty_state_briefing(client):
    """
    Test 2: Empty-state briefing when no open records exist in database.
    """
    response = client.post("/api/v1/handovers/briefing", json={
        "incoming_shift": "morning"
    })
    assert response.status_code == 200
    data = response.json()

    assert data["total_unresolved_count"] == 0
    assert data["high_priority_count"] == 0
    assert len(data["all_unresolved"]) == 0
    assert "completely clear" in data["spoken_summary"].lower() or "zero unresolved" in data["spoken_summary"].lower()


def test_3_multiple_categories(client, seed_briefing_entries):
    """
    Test 3: Multiple categories correctly segmented in categorized_items.
    """
    response = client.post("/api/v1/handovers/briefing", json={
        "incoming_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    cats = data["categorized_items"]

    assert len(cats["pending_orders"]) >= 1
    assert any("biryani" in e["title"].lower() or "table 4" in (e["location"] or "").lower() for e in cats["pending_orders"])

    assert len(cats["kitchen_equipment"]) >= 1
    assert any("freezer" in e["title"].lower() or "ac" in e["title"].lower() for e in cats["kitchen_equipment"])

    assert len(cats["supplier_delivery"]) >= 1
    assert any("packaging" in e["title"].lower() or "boxes" in e["title"].lower() for e in cats["supplier_delivery"])

    assert len(cats["customer_front_of_house"]) >= 1
    assert any("pos" in e["title"].lower() or "printer" in e["title"].lower() for e in cats["customer_front_of_house"])


def test_4_priority_grouping(client, seed_briefing_entries):
    """
    Test 4: Priority ordering ensures urgent issues appear at the top.
    """
    response = client.post("/api/v1/handovers/briefing", json={
        "incoming_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()
    records = data["all_unresolved"]

    # First record must be urgent priority
    assert records[0]["priority"] == "urgent"
    assert "urgent" in [r["priority"] for r in records[:2]]


def test_5_correct_record_attribution(client, seed_briefing_entries):
    """
    Test 5: Each briefing item retains ID, transcript, category, location, reporter, timestamp, and status.
    """
    response = client.post("/api/v1/handovers/briefing", json={
        "incoming_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()

    for item in data["all_unresolved"]:
        assert item["id"] is not None
        assert item["title"] is not None and len(item["title"]) > 0
        assert item["transcript"] is not None and len(item["transcript"]) > 0
        assert item["category"] in ["kitchen", "inventory", "maintenance", "front_of_house", "staff", "general"]
        assert item["logged_by"] is not None
        assert item["created_at"] is not None
        assert item["status"] in ["open", "in_progress"]


def test_6_resolved_records_excluded_from_active_pending(client, seed_briefing_entries):
    """
    Test 6: Formally resolved records are excluded from active pending counts and appear in recently_resolved.
    """
    # Resolve record #1 (Deep freezer)
    target_id = seed_briefing_entries[0]["id"]
    resolve_res = client.post(f"/api/v1/entries/{target_id}/resolve", json={
        "resolution_notes": "Technician Manoj replaced rubber gasket at 11:30 AM, temp back to -18C.",
        "resolved_by": "Service Tech"
    })
    assert resolve_res.status_code == 200

    # Request briefing
    response = client.post("/api/v1/handovers/briefing", json={
        "incoming_shift": "evening"
    })
    assert response.status_code == 200
    data = response.json()

    # Total unresolved must now be 4 (was 5)
    assert data["total_unresolved_count"] == 4
    unresolved_ids = [r["id"] for r in data["all_unresolved"]]
    assert target_id not in unresolved_ids

    # Must be in recently_resolved
    recent_ids = [r["id"] for r in data["categorized_items"]["recently_resolved"]]
    assert target_id in recent_ids
    resolved_item = next(r for r in data["categorized_items"]["recently_resolved"] if r["id"] == target_id)
    assert resolved_item["status"] == "resolved"
    assert "replaced rubber gasket" in resolved_item["resolution_notes"]


def test_7_explicit_incoming_shift_selection(client):
    """
    Test 7: Verify shift predecessor sequence for all 4 incoming shift choices:
    - morning -> previous is night
    - afternoon -> previous is morning
    - evening -> previous is afternoon
    - night -> previous is evening
    """
    shifts = [
        ("morning", "night"),
        ("afternoon", "morning"),
        ("evening", "afternoon"),
        ("night", "evening")
    ]
    for inc, expected_prev in shifts:
        res = client.post("/api/v1/handovers/briefing", json={"incoming_shift": inc})
        assert res.status_code == 200
        data = res.json()
        assert data["incoming_shift"] == inc
        assert data["previous_shift"] == expected_prev


def test_8_missing_shift_context(client):
    """
    Test 8: When incoming shift is missing or unrecognized, asks for clarification rather than guessing.
    """
    # None
    res_none = client.post("/api/v1/handovers/briefing", json={"incoming_shift": None})
    assert res_none.status_code == 200
    d_none = res_none.json()
    assert d_none["clarification_needed"] is True
    assert "Which incoming shift" in d_none["clarification_prompt"]

    # Unrecognized string
    res_inv = client.post("/api/v1/handovers/briefing", json={"incoming_shift": "invalid_shift_name"})
    assert res_inv.status_code == 200
    d_inv = res_inv.json()
    assert d_inv["clarification_needed"] is True
    assert "Which incoming shift" in d_inv["clarification_prompt"]


def test_9_no_database_writes_during_briefing_generation(client, db_session, seed_briefing_entries):
    """
    Test 9: Briefing generation is strictly read-only. Database record count MUST NOT change.
    """
    pre_count = db_session.query(OperationalEntry).count()

    # Invoke multiple briefings via POST and GET
    client.post("/api/v1/handovers/briefing", json={"incoming_shift": "morning"})
    client.post("/api/v1/handovers/briefing", json={"incoming_shift": "afternoon"})
    client.post("/api/v1/handovers/briefing", json={"incoming_shift": "evening"})
    client.get("/api/v1/handovers/briefing?incoming_shift=night")

    post_count = db_session.query(OperationalEntry).count()
    assert pre_count == post_count, "Briefing generation must NEVER perform database writes!"


def test_10_correct_record_ids_passed_to_resolution_workflow(client, seed_briefing_entries):
    """
    Test 10: Verify briefing item IDs are valid and integrate directly with the resolution workflow.
    """
    # 1. Fetch briefing
    res1 = client.post("/api/v1/handovers/briefing", json={"incoming_shift": "evening"})
    data1 = res1.json()
    assert data1["total_unresolved_count"] >= 1

    # Pick an item from pending_orders
    order_item = data1["categorized_items"]["pending_orders"][0]
    target_id = order_item["id"]

    # 2. Resolve using the exact ID returned in the briefing
    res_resolve = client.post(f"/api/v1/entries/{target_id}/resolve", json={
        "resolution_notes": "Delivered to Table 4, customer satisfied.",
        "resolved_by": "Floor Captain"
    })
    assert res_resolve.status_code == 200

    # 3. Regenerate briefing -> verify the resolved record is removed from pending_orders
    res2 = client.post("/api/v1/handovers/briefing", json={"incoming_shift": "evening"})
    data2 = res2.json()
    new_pending_order_ids = [r["id"] for r in data2["categorized_items"]["pending_orders"]]
    assert target_id not in new_pending_order_ids


def test_11_no_duplicate_records_across_categories_and_accurate_counts(client):
    """
    Regression: Each unresolved record must appear in exactly one primary category,
    and unrelated general/FOH records must not inflate Kitchen & Equipment counts.
    """
    records = [
        {
            "title": "Deep freezer temperature check & gasket maintenance",
            "transcript": "Deep freezer 2 gasket loose urgently need repair",
            "category": "maintenance",
            "priority": "urgent",
            "shift_type": "morning",
            "logged_by": "Vikram",
        },
        {
            "title": "Table 4 AC unit leaking water",
            "transcript": "Table 4 AC unit leaking water onto floor",
            "category": "maintenance",
            "priority": "urgent",
            "shift_type": "evening",
            "location": "Table 4",
            "logged_by": "Lead Ramesh",
        },
        {
            "title": "General guest seating note",
            "transcript": "Guest requested quiet corner seating",
            "category": "general",
            "priority": "medium",
            "shift_type": "evening",
            "logged_by": "Host",
        },
    ]
    for r in records:
        assert client.post("/api/v1/entries", json=r).status_code == 201

    res = client.post("/api/v1/handovers/briefing", json={"incoming_shift": "night"})
    assert res.status_code == 200
    data = res.json()
    cats = data["categorized_items"]

    # Collect IDs across the 4 mutually-exclusive operational categories
    cat_lists = [
        cats["pending_orders"],
        cats["kitchen_equipment"],
        cats["supplier_delivery"],
        cats["customer_front_of_house"],
    ]
    all_cat_ids = [item["id"] for lst in cat_lists for item in lst]
    assert len(all_cat_ids) == len(set(all_cat_ids)), "Record appeared in multiple briefing categories!"
    assert len(all_cat_ids) == data["total_unresolved_count"]

    # Kitchen & Equipment must only contain the 2 maintenance records, not the general seating note
    assert len(cats["kitchen_equipment"]) == 2
    # Both urgent records must be included in the spoken summary
    spoken = data["spoken_summary"]
    assert "Deep freezer temperature check & gasket maintenance" in spoken
    assert "Table 4 AC unit leaking water" in spoken
    assert spoken.count("Table 4 AC unit leaking water") == 1
