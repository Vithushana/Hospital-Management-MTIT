import os
import random
import sqlite3
from datetime import datetime, timezone

from flask import Flask, g, jsonify, request

app = Flask(__name__)

DB_PATH = os.path.join(os.path.dirname(__file__), "appointments.db")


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
        CREATE TABLE IF NOT EXISTS appointments (
            id TEXT PRIMARY KEY,
            patient_id TEXT NOT NULL,
            doctor_id TEXT NOT NULL,
            appointment_time TEXT NOT NULL,
            notes TEXT,
            created_by TEXT,
            created_by_role TEXT,
            created_at TEXT NOT NULL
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
    ensure_column(conn, "appointments", "deleted_at", "TEXT")
    conn.commit()

    count = conn.execute("SELECT COUNT(*) AS count FROM appointments").fetchone()["count"]
    if count == 0:
        seed_data = [
            ("A-501", "P-101", "D-301", "2026-03-19 10:00", "General consultation", "system", "admin"),
            ("A-502", "P-102", "D-302", "2026-03-19 11:30", "Follow-up", "system", "admin"),
        ]
        for row in seed_data:
            conn.execute(
                """
                INSERT INTO appointments (
                    id, patient_id, doctor_id, appointment_time, notes, created_by, created_by_role, created_at, deleted_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
                """,
                (*row, utc_now()),
            )
        conn.commit()

    conn.close()


def serialize(row):
    return {
        "id": row["id"],
        "patientId": row["patient_id"],
        "doctorId": row["doctor_id"],
        "time": row["appointment_time"],
        "notes": row["notes"] or "",
        "createdBy": row["created_by"] or "",
        "createdByRole": row["created_by_role"] or "",
        "createdAt": row["created_at"],
    }


def validate_payload(body):
    patient_id = str(body.get("patientId", "")).strip()
    doctor_id = str(body.get("doctorId", "")).strip()

    appointment_date = str(body.get("date", "")).strip()
    appointment_time = str(body.get("time", "")).strip()
    combined_time = str(body.get("appointmentTime", "")).strip()
    notes = str(body.get("notes", "")).strip()

    if not patient_id or not doctor_id:
        return None, "patientId and doctorId are required."

    if not combined_time:
        if appointment_date and appointment_time:
            combined_time = f"{appointment_date} {appointment_time}"
        else:
            return None, "date and time are required."

    payload = {
        "patient_id": patient_id,
        "doctor_id": doctor_id,
        "appointment_time": combined_time,
        "notes": notes,
        "created_by": str(body.get("createdBy", "")).strip(),
        "created_by_role": str(body.get("createdByRole", "")).strip(),
    }
    return payload, None


@app.get("/health")
def health():
    return jsonify({"service": "appointment-service", "status": "UP"})


@app.get("/")
def get_appointments():
    from_date = str(request.args.get("fromDate", "")).strip()
    to_date = str(request.args.get("toDate", "")).strip()
    patient_id = str(request.args.get("patientId", "")).strip()
    doctor_id = str(request.args.get("doctorId", "")).strip()
    creator_role = str(request.args.get("createdByRole", "")).strip().lower()
    query = str(request.args.get("q", "")).strip().lower()

    sql = "SELECT * FROM appointments WHERE deleted_at IS NULL"
    params = []

    if from_date:
        sql += " AND appointment_time >= ?"
        params.append(from_date)
    if to_date:
        sql += " AND appointment_time <= ?"
        params.append(to_date)
    if patient_id:
        sql += " AND patient_id = ?"
        params.append(patient_id)
    if doctor_id:
        sql += " AND doctor_id = ?"
        params.append(doctor_id)
    if creator_role:
        sql += " AND lower(created_by_role) = ?"
        params.append(creator_role)
    if query:
        sql += " AND (lower(id) LIKE ? OR lower(patient_id) LIKE ? OR lower(doctor_id) LIKE ? OR lower(notes) LIKE ? OR lower(appointment_time) LIKE ?)"
        q_like = f"%{query}%"
        params.extend([q_like, q_like, q_like, q_like, q_like])

    sql += " ORDER BY created_at DESC"
    rows = get_db().execute(sql, tuple(params)).fetchall()
    return jsonify([serialize(row) for row in rows])


@app.post("/")
def create_appointment():
    body = request.get_json(silent=True) or {}
    payload, error = validate_payload(body)
    if error:
        return jsonify({"message": error}), 400

    appointment_id = f"A-{random.randint(100, 999)}{int(datetime.now(timezone.utc).timestamp()) % 1000}"
    created_at = utc_now()

    db = get_db()
    db.execute(
        """
        INSERT INTO appointments (
            id, patient_id, doctor_id, appointment_time, notes, created_by, created_by_role, created_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
        """,
        (
            appointment_id,
            payload["patient_id"],
            payload["doctor_id"],
            payload["appointment_time"],
            payload["notes"],
            payload["created_by"],
            payload["created_by_role"],
            created_at,
        ),
    )
    log_event("create", appointment_id, payload["appointment_time"])
    db.commit()

    row = db.execute("SELECT * FROM appointments WHERE id = ?", (appointment_id,)).fetchone()
    return jsonify(serialize(row)), 201


@app.get("/<appointment_id>")
def get_appointment(appointment_id):
    row = get_db().execute("SELECT * FROM appointments WHERE id = ? AND deleted_at IS NULL", (appointment_id,)).fetchone()
    if not row:
        return jsonify({"message": "Appointment not found."}), 404
    return jsonify(serialize(row))


@app.put("/<appointment_id>")
def update_appointment(appointment_id):
    db = get_db()
    exists = db.execute("SELECT 1 FROM appointments WHERE id = ? AND deleted_at IS NULL", (appointment_id,)).fetchone()
    if not exists:
        return jsonify({"message": "Appointment not found."}), 404

    body = request.get_json(silent=True) or {}
    payload, error = validate_payload(body)
    if error:
        return jsonify({"message": error}), 400

    db.execute(
        """
        UPDATE appointments
        SET patient_id = ?, doctor_id = ?, appointment_time = ?, notes = ?, created_by = ?, created_by_role = ?
        WHERE id = ?
        """,
        (
            payload["patient_id"],
            payload["doctor_id"],
            payload["appointment_time"],
            payload["notes"],
            payload["created_by"],
            payload["created_by_role"],
            appointment_id,
        ),
    )
    log_event("update", appointment_id, payload["appointment_time"])
    db.commit()
    row = db.execute("SELECT * FROM appointments WHERE id = ?", (appointment_id,)).fetchone()
    return jsonify(serialize(row))


@app.delete("/<appointment_id>")
def delete_appointment(appointment_id):
    db = get_db()
    exists = db.execute("SELECT 1 FROM appointments WHERE id = ? AND deleted_at IS NULL", (appointment_id,)).fetchone()
    if not exists:
        return jsonify({"message": "Appointment not found."}), 404
    db.execute("UPDATE appointments SET deleted_at = ? WHERE id = ?", (utc_now(), appointment_id))
    log_event("soft-delete", appointment_id, "Appointment archived")
    db.commit()
    return ("", 204)


@app.get("/audit")
def list_audit_logs():
    rows = get_db().execute("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200").fetchall()
    return jsonify(
        [
            {
                "id": row["id"],
                "action": row["action"],
                "targetId": row["target_id"],
                "payload": row["payload"],
                "createdAt": row["created_at"],
            }
            for row in rows
        ]
    )


if __name__ == "__main__":
    init_db()
    app.run(host="0.0.0.0", port=5003, debug=True)
