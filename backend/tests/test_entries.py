def test_create_and_get_entry(client):
    payload = {
        "title": "Tandoor burner low pressure",
        "transcript": "Tandoor burner 1 is giving very low flame. Chef Manoj checked and says pipeline pressure seems low.",
        "category": "kitchen",
        "priority": "high",
        "shift_type": "morning",
        "logged_by": "Rohan"
    }
    response = client.post("/api/v1/entries", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["id"] is not None
    assert data["status"] == "open"
    assert data["title"] == payload["title"]
    # Verbatim transcript preserved
    assert data["transcript"] == payload["transcript"]

    # Verify retrieval
    get_res = client.get(f"/api/v1/entries/{data['id']}")
    assert get_res.status_code == 200
    assert get_res.json()["title"] == payload["title"]


def test_resolve_entry(client):
    # Create entry first
    payload = {
        "title": "Packaging boxes low",
        "transcript": "Medium biryani container boxes khatam ho rahe hain. Only 15 boxes left.",
        "category": "inventory",
        "priority": "high",
        "shift_type": "morning",
        "logged_by": "Sunil"
    }
    create_res = client.post("/api/v1/entries", json=payload)
    entry_id = create_res.json()["id"]

    # Resolve entry
    resolve_payload = {
        "resolution_notes": "Received 200 medium boxes from supplier Metro Packaging at 3 PM.",
        "resolved_by": "Amit (Store In-charge)"
    }
    resolve_res = client.post(f"/api/v1/entries/{entry_id}/resolve", json=resolve_payload)
    assert resolve_res.status_code == 200
    res_data = resolve_res.json()
    assert res_data["status"] == "resolved"
    assert res_data["resolution_notes"] == resolve_payload["resolution_notes"]
    assert res_data["resolved_by"] == resolve_payload["resolved_by"]
    assert res_data["resolved_at"] is not None


def test_filter_entries(client):
    client.post("/api/v1/entries", json={
        "title": "Kitchen Chimney Cleaning",
        "transcript": "Exhaust chimney needs degreasing.",
        "category": "kitchen",
        "priority": "low",
        "shift_type": "morning",
        "logged_by": "Chef"
    })
    client.post("/api/v1/entries", json={
        "title": "POS Paper Roll",
        "transcript": "Billing thermal paper roll almost over.",
        "category": "front_of_house",
        "priority": "urgent",
        "shift_type": "morning",
        "logged_by": "Cashier"
    })

    # Filter by category
    res = client.get("/api/v1/entries?category=kitchen")
    assert res.status_code == 200
    items = res.json()
    assert len(items) == 1
    assert items[0]["category"] == "kitchen"

    # Filter by priority
    res_urgent = client.get("/api/v1/entries?priority=urgent")
    assert res_urgent.status_code == 200
    urgent_items = res_urgent.json()
    assert len(urgent_items) == 1
    assert urgent_items[0]["priority"] == "urgent"


def test_validation_rejects_invalid_category_priority_status(client):
    # Invalid category on create
    res_cat = client.post("/api/v1/entries", json={
        "title": "Test",
        "transcript": "Test transcript",
        "category": "invalid_cat",
        "priority": "medium"
    })
    assert res_cat.status_code == 422

    # Invalid priority on create
    res_prio = client.post("/api/v1/entries", json={
        "title": "Test",
        "transcript": "Test transcript",
        "category": "kitchen",
        "priority": "extreme"
    })
    assert res_prio.status_code == 422

    # Invalid category on voice confirm
    res_confirm = client.post("/api/v1/voice/confirm", json={
        "title": "Test",
        "transcript": "Test transcript",
        "category": "not_a_category",
        "priority": "high"
    })
    assert res_confirm.status_code == 422

    # Create valid entry then test invalid status on PATCH
    created = client.post("/api/v1/entries", json={
        "title": "Valid Entry",
        "transcript": "Valid transcript",
        "category": "kitchen",
        "priority": "low"
    })
    assert created.status_code == 201
    entry_id = created.json()["id"]

    res_patch = client.patch(f"/api/v1/entries/{entry_id}", json={"status": "archived"})
    assert res_patch.status_code == 422


def test_resolve_rejects_empty_notes_and_already_resolved(client):
    created = client.post("/api/v1/entries", json={
        "title": "Freezer Door",
        "transcript": "Freezer door gasket loose",
        "category": "maintenance",
        "priority": "high"
    })
    assert created.status_code == 201
    entry_id = created.json()["id"]

    # Empty / whitespace resolution notes must be rejected (422)
    res_empty = client.post(f"/api/v1/entries/{entry_id}/resolve", json={
        "resolution_notes": "   ",
        "resolved_by": "Tech"
    })
    assert res_empty.status_code == 422

    # Valid resolution succeeds
    res_ok = client.post(f"/api/v1/entries/{entry_id}/resolve", json={
        "resolution_notes": "Replaced gasket",
        "resolved_by": "Tech"
    })
    assert res_ok.status_code == 200

    # Re-resolving an already-resolved entry returns 409 Conflict
    res_dup = client.post(f"/api/v1/entries/{entry_id}/resolve", json={
        "resolution_notes": "Duplicate attempt",
        "resolved_by": "Tech"
    })
    assert res_dup.status_code == 409


def test_invalid_entry_id_rejected(client):
    assert client.get("/api/v1/entries/0").status_code == 422
    assert client.get("/api/v1/entries/-5").status_code == 422
    assert client.get("/api/v1/entries/abc").status_code == 422
    assert client.get("/api/v1/entries/999999").status_code == 404
    assert client.post("/api/v1/entries/0/resolve", json={"resolution_notes": "Done"}).status_code == 422
