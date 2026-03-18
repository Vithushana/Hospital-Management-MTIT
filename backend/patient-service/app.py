import os
import random
import sqlite3
from datetime import datetime, timezone

from flask import Flask, g, jsonify, request

app = Flask(__name__)

DB_PATH = os.path.join(os.path.dirname(__file__), "patients.db")


def utc_now():
    return datetime.now(timezone.utc).isoformat()


def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db


@app.teardown_appcontext
def close_db(_error):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def ensure_column(conn, table, column, definition):
    columns = [row["name"] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()]
    if column not in columns:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")


def log_event(action, target_id, payload):
    get_db().execute(
        """
        INSERT INTO audit_logs (action, target_id, payload, created_at)
        VALUES (?, ?, ?, ?)
        """,
        (action, target_id, payload, utc_now()),
    )


def init_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS patients (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            gender TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            action TEXT NOT NULL,
            target_id TEXT NOT NULL,
            payload TEXT,
            created_at TEXT NOT NULL
        )
        """
    )
    ensure_column(conn, "patients", "deleted_at", "TEXT")
    conn.commit()

    count = conn.execute("SELECT COUNT(*) AS c FROM patients").fetchone()["c"]
    if count == 0:
        seed = [
            ("P-101", "Aarav Kumar", "aarav@example.com", "+91-9876543210", "male"),
            ("P-102", "Nila Raj", "nila@example.com", "+91-9876500011", "female"),
        ]
        for row in seed:
            conn.execute(
                """
                INSERT INTO patients (id, name, email, phone, gender, created_at, updated_at, deleted_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
                """,
                (*row, utc_now(), utc_now()),
            )
        conn.commit()
    conn.close()


def serialize(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "phone": row["phone"],
        "gender": row["gender"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


def validate_payload(body):
    name = str(body.get("name", "")).strip()
    email = str(body.get("email", "")).strip()
    phone = str(body.get("phone", "")).strip()
    gender = str(body.get("gender", "")).strip().lower() or "other"

    if not name or not email or not phone:
        return None, "name, email, and phone are required."
    if gender not in {"male", "female", "other"}:
        return None, "gender must be male, female, or other."

    return {
        "name": name,
        "email": email,
        "phone": phone,
        "gender": gender,
    }, None


@app.get("/health")
def health():
    return jsonify({"service": "patient-service", "status": "UP"})


@app.get("/")
def get_patients():
    q = str(request.args.get("q", "")).strip().lower()
    db = get_db()
    if q:
        rows = db.execute(
            """
            SELECT * FROM patients
            WHERE deleted_at IS NULL AND (LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(phone) LIKE ?)
            ORDER BY created_at DESC
            """,
            (f"%{q}%", f"%{q}%", f"%{q}%"),
        ).fetchall()
    else:
        rows = db.execute("SELECT * FROM patients WHERE deleted_at IS NULL ORDER BY created_at DESC").fetchall()
    return jsonify([serialize(row) for row in rows])


@app.get("/<patient_id>")
def get_patient(patient_id):
    row = get_db().execute("SELECT * FROM patients WHERE id = ? AND deleted_at IS NULL", (patient_id,)).fetchone()
    if not row:
        return jsonify({"message": "Patient not found."}), 404
    return jsonify(serialize(row))


@app.post("/")
def create_patient():
    payload, error = validate_payload(request.get_json(silent=True) or {})
    if error:
        return jsonify({"message": error}), 400

    patient_id = f"P-{random.randint(100, 999)}{int(datetime.now(timezone.utc).timestamp()) % 1000}"
    db = get_db()
    db.execute(
        """
        INSERT INTO patients (id, name, email, phone, gender, created_at, updated_at, deleted_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
        """,
        (
            patient_id,
            payload["name"],
            payload["email"],
            payload["phone"],
            payload["gender"],
            utc_now(),
            utc_now(),
        ),
    )
    log_event("create", patient_id, payload["name"])
    db.commit()
    row = db.execute("SELECT * FROM patients WHERE id = ?", (patient_id,)).fetchone()
    return jsonify(serialize(row)), 201


@app.put("/<patient_id>")
def update_patient(patient_id):
    db = get_db()
    exists = db.execute("SELECT 1 FROM patients WHERE id = ? AND deleted_at IS NULL", (patient_id,)).fetchone()
    if not exists:
        return jsonify({"message": "Patient not found."}), 404

    payload, error = validate_payload(request.get_json(silent=True) or {})
    if error:
        return jsonify({"message": error}), 400

    db.execute(
        """
        UPDATE patients
        SET name = ?, email = ?, phone = ?, gender = ?, updated_at = ?
        WHERE id = ?
        """,
        (payload["name"], payload["email"], payload["phone"], payload["gender"], utc_now(), patient_id),
    )
    log_event("update", patient_id, payload["name"])
    db.commit()
    row = db.execute("SELECT * FROM patients WHERE id = ?", (patient_id,)).fetchone()
    return jsonify(serialize(row))


@app.delete("/<patient_id>")
def delete_patient(patient_id):
    db = get_db()
    exists = db.execute("SELECT 1 FROM patients WHERE id = ? AND deleted_at IS NULL", (patient_id,)).fetchone()
    if not exists:
        return jsonify({"message": "Patient not found."}), 404

    db.execute("UPDATE patients SET deleted_at = ?, updated_at = ? WHERE id = ?", (utc_now(), utc_now(), patient_id))
    log_event("soft-delete", patient_id, "Patient archived")
    db.commit()
    return ("", 204)


if __name__ == "__main__":
    init_db()
    app.run(host="0.0.0.0", port=5001, debug=True)
