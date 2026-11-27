def test_shift_handover_summary_and_creation(client):
    # Add an open issue
    client.post("/api/v1/entries", json={
        "title": "AC in Family Section leaking water",
        "transcript": "Family section AC unit 2 water pipe leaking over table 12.",
        "category": "maintenance",
        "priority": "urgent",
        "shift_type": "morning",
        "logged_by": "Supervisor Rajesh"
    })

    # Fetch handover summary
    summary_res = client.get("/api/v1/handovers/current-summary")
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert summary["open_entries_count"] >= 1
    assert summary["urgent_entries_count"] >= 1
    assert len(summary["pending_entries"]) >= 1

    # Record handover
    handover_payload = {
        "shift_type": "morning_to_evening",
        "shift_date": "2026-11-27",
        "outgoing_lead": "Rajesh (Morning Lead)",
        "incoming_lead": "Pooja (Evening Lead)",
        "summary": "Lunch rush went smooth. AC leaking at table 12 needs follow-up with technician arriving at 4 PM.",
        "notes": "Table 12 kept blocked till repair is done."
    }
    create_res = client.post("/api/v1/handovers", json=handover_payload)
    assert create_res.status_code == 201
    handover = create_res.json()
    assert handover["outgoing_lead"] == handover_payload["outgoing_lead"]
    assert handover["open_items_count"] >= 1

    # Verify handover listed
    list_res = client.get("/api/v1/handovers")
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 1

    # Verify activity log captured it
    act_res = client.get("/api/v1/activities")
    assert act_res.status_code == 200
    actions = [a["action"] for a in act_res.json()]
    assert "HANDOVER_COMPLETED" in actions
