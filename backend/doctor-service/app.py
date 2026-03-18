import os
import random
import sqlite3
from datetime import datetime, timezone

from flask import Flask, g, jsonify, request

app = Flask(__name__)

DB_PATH = os.path.join(os.path.dirname(__file__), "doctors.db")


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
        CREATE TABLE IF NOT EXISTS doctors (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            speciality TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            availability TEXT NOT NULL,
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
    ensure_column(conn, "doctors", "deleted_at", "TEXT")
    conn.commit()

    count = conn.execute("SELECT COUNT(*) AS c FROM doctors").fetchone()["c"]
    if count == 0:
        seed = [
            ("D-301", "Dr. Meera", "Cardiology", "meera@healthcare.com", "+91-9000000001", "Mon-Fri 09:00-17:00"),
            ("D-302", "Dr. Sanjay", "Neurology", "sanjay@healthcare.com", "+91-9000000002", "Mon-Sat 10:00-18:00"),
        ]
        for row in seed:
            conn.execute(
                """
                INSERT INTO doctors (id, name, speciality, email, phone, availability, created_at, updated_at, deleted_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
                """,
                (*row, utc_now(), utc_now()),
            )
        conn.commit()
    conn.close()


def serialize(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "speciality": row["speciality"],
        "email": row["email"],
        "phone": row["phone"],
        "availability": row["availability"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


def validate_payload(body):
    name = str(body.get("name", "")).strip()
    speciality = str(body.get("speciality", "")).strip()
    email = str(body.get("email", "")).strip()
    phone = str(body.get("phone", "")).strip()
    availability = str(body.get("availability", "")).strip() or "Mon-Fri 09:00-17:00"

    if not name or not speciality or not email or not phone:
        return None, "name, speciality, email and phone are required."

    return {
        "name": name,
        "speciality": speciality,
        "email": email,
        "phone": phone,
        "availability": availability,
    }, None


@app.get("/health")
def health():
    return jsonify({"service": "doctor-service", "status": "UP"})


@app.get("/")
def get_doctors():
    q = str(request.args.get("q", "")).strip().lower()
    db = get_db()
    if q:
        rows = db.execute(
            """
            SELECT * FROM doctors
            WHERE deleted_at IS NULL AND (LOWER(name) LIKE ? OR LOWER(speciality) LIKE ? OR LOWER(email) LIKE ?)
            ORDER BY created_at DESC
            """,
            (f"%{q}%", f"%{q}%", f"%{q}%"),
        ).fetchall()
    else:
        rows = db.execute("SELECT * FROM doctors WHERE deleted_at IS NULL ORDER BY created_at DESC").fetchall()
    return jsonify([serialize(row) for row in rows])


@app.get("/<doctor_id>")
def get_doctor(doctor_id):
    row = get_db().execute("SELECT * FROM doctors WHERE id = ? AND deleted_at IS NULL", (doctor_id,)).fetchone()
    if not row:
        return jsonify({"message": "Doctor not found."}), 404
    return jsonify(serialize(row))


@app.post("/")
def create_doctor():
    payload, error = validate_payload(request.get_json(silent=True) or {})
    if error:
        return jsonify({"message": error}), 400

    doctor_id = f"D-{random.randint(100, 999)}{int(datetime.now(timezone.utc).timestamp()) % 1000}"
    db = get_db()
    db.execute(
        """
        INSERT INTO doctors (id, name, speciality, email, phone, availability, created_at, updated_at, deleted_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
        """,
        (
            doctor_id,
            payload["name"],
            payload["speciality"],
            payload["email"],
            payload["phone"],
            payload["availability"],
            utc_now(),
            utc_now(),
        ),
    )
    log_event("create", doctor_id, payload["name"])
    db.commit()
    row = db.execute("SELECT * FROM doctors WHERE id = ?", (doctor_id,)).fetchone()
    return jsonify(serialize(row)), 201


@app.put("/<doctor_id>")
def update_doctor(doctor_id):
    db = get_db()
    exists = db.execute("SELECT 1 FROM doctors WHERE id = ? AND deleted_at IS NULL", (doctor_id,)).fetchone()
    if not exists:
        return jsonify({"message": "Doctor not found."}), 404

    payload, error = validate_payload(request.get_json(silent=True) or {})
    if error:
        return jsonify({"message": error}), 400

    db.execute(
        """
        UPDATE doctors
        SET name = ?, speciality = ?, email = ?, phone = ?, availability = ?, updated_at = ?
        WHERE id = ?
        """,
        (
            payload["name"],
            payload["speciality"],
            payload["email"],
            payload["phone"],
            payload["availability"],
            utc_now(),
            doctor_id,
        ),
    )
    log_event("update", doctor_id, payload["name"])
    db.commit()
    row = db.execute("SELECT * FROM doctors WHERE id = ?", (doctor_id,)).fetchone()
    return jsonify(serialize(row))


@app.delete("/<doctor_id>")
def delete_doctor(doctor_id):
    db = get_db()
    exists = db.execute("SELECT 1 FROM doctors WHERE id = ? AND deleted_at IS NULL", (doctor_id,)).fetchone()
    if not exists:
        return jsonify({"message": "Doctor not found."}), 404

    db.execute("UPDATE doctors SET deleted_at = ?, updated_at = ? WHERE id = ?", (utc_now(), utc_now(), doctor_id))
    log_event("soft-delete", doctor_id, "Doctor archived")
    db.commit()
    return ("", 204)


if __name__ == "__main__":
    init_db()
    app.run(host="0.0.0.0", port=5002, debug=True)
