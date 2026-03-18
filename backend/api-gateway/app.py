import os
import sqlite3
from datetime import datetime, timedelta, timezone
from functools import wraps

import jwt
import requests
from flask import Flask, Response, g, jsonify, request
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash

app = Flask(__name__)
CORS(
    app,
    origins=["http://localhost:5173"],
    allow_headers=["Content-Type", "Authorization"],
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
)

JWT_SECRET = os.getenv("JWT_SECRET", "assignment2-super-secret-jwt-key")
JWT_ALGORITHM = "HS256"
JWT_EXPIRES_HOURS = 24

DB_PATH = os.path.join(os.path.dirname(__file__), "gateway_auth.db")

ROLE_PATIENT = "patient"
ROLE_DOCTOR = "doctor"
ROLE_ADMIN = "admin"
VALID_ROLES = {ROLE_PATIENT, ROLE_DOCTOR, ROLE_ADMIN}

SERVICE_MAP = {
    "patients": "http://localhost:5001",
    "doctors": "http://localhost:5002",
    "appointments": "http://localhost:5003",
    "billing": "http://localhost:5004",
}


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


def log_auth_event(action, target_id, payload):
    get_db().execute(
        """
        INSERT INTO auth_audit_logs (action, target_id, payload, actor_id, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (
            action,
            target_id,
            payload,
            g.current_user["id"] if hasattr(g, "current_user") and g.current_user else "system",
            datetime.now(timezone.utc).isoformat(),
        ),
    )


def init_auth_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS auth_audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            action TEXT NOT NULL,
            target_id TEXT NOT NULL,
            payload TEXT,
            actor_id TEXT,
            created_at TEXT NOT NULL
        )
        """
    )
    ensure_column(conn, "users", "deleted_at", "TEXT")
    conn.commit()

    seeds = [
        ("U-100", "Demo", "Patient", "demo@healthcare.com", "Demo@1234", ROLE_PATIENT),
        ("U-200", "Dr", "Meera", "doctor@healthcare.com", "Doctor@1234", ROLE_DOCTOR),
        ("U-300", "System", "Admin", "admin@healthcare.com", "Admin@1234", ROLE_ADMIN),
    ]

    for user_id, first_name, last_name, email, plain_password, role in seeds:
        exists = conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone()
        if exists:
            continue
        conn.execute(
            """
            INSERT INTO users (id, first_name, last_name, email, password_hash, role, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                first_name,
                last_name,
                email,
                generate_password_hash(plain_password),
                role,
                datetime.now(timezone.utc).isoformat(),
            ),
        )
    conn.commit()
    conn.close()


def issue_token(user_row):
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_row["id"],
        "email": user_row["email"],
        "role": user_row["role"],
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=JWT_EXPIRES_HOURS)).timestamp()),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def read_bearer_token():
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    return auth_header.split(" ", 1)[1].strip()


def auth_required(roles=None):
    allowed_roles = set(roles or [])

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            if request.method == "OPTIONS":
                return ("", 204)

            token = read_bearer_token()
            if not token:
                return jsonify({"message": "Missing Bearer token."}), 401

            try:
                claims = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            except jwt.ExpiredSignatureError:
                return jsonify({"message": "Token expired. Please login again."}), 401
            except jwt.InvalidTokenError:
                return jsonify({"message": "Invalid token."}), 401

            g.current_user = {
                "id": claims.get("sub"),
                "email": claims.get("email"),
                "role": claims.get("role"),
            }

            if allowed_roles and g.current_user["role"] not in allowed_roles:
                return jsonify({"message": "You do not have permission to access this resource."}), 403

            return fn(*args, **kwargs)

        return wrapper

    return decorator


def serialize_user(user_row):
    return {
        "id": user_row["id"],
        "name": f"{user_row['first_name']} {user_row['last_name']}",
        "firstName": user_row["first_name"],
        "lastName": user_row["last_name"],
        "email": user_row["email"],
        "role": user_row["role"],
    }


def proxy_request(service_name: str, path: str = ""):
    target_base = SERVICE_MAP.get(service_name)
    if not target_base:
        return jsonify({"error": "Unknown service"}), 404

    target_url = f"{target_base}/{path}" if path else target_base
    headers = {k: v for k, v in request.headers if k.lower() != "host"}
    payload = request.get_json(silent=True)

    if service_name == "appointments" and request.method == "POST" and payload is not None:
        payload["createdBy"] = g.current_user["id"]
        payload["createdByRole"] = g.current_user["role"]

    upstream = requests.request(
        method=request.method,
        url=target_url,
        headers=headers,
        params=request.args,
        json=payload,
        data=request.get_data() if request.get_data() and payload is None else None,
        timeout=15,
    )

    response_headers = {
        key: value
        for key, value in upstream.headers.items()
        if key.lower() not in {"content-encoding", "transfer-encoding", "connection"}
    }

    return Response(upstream.content, status=upstream.status_code, headers=response_headers)


@app.get("/health")
def health():
    return jsonify({"service": "api-gateway", "status": "UP"})


@app.post("/api/auth/register")
def register():
    body = request.get_json(silent=True) or {}
    first_name = str(body.get("firstName", "")).strip()
    last_name = str(body.get("lastName", "")).strip()
    email = str(body.get("email", "")).strip().lower()
    password = str(body.get("password", ""))
    role = str(body.get("role", ROLE_PATIENT)).strip().lower()

    if not first_name or not last_name or not email or not password:
        return jsonify({"message": "firstName, lastName, email and password are required."}), 400
    if role not in VALID_ROLES:
        return jsonify({"message": "Invalid role. Use patient, doctor or admin."}), 400
    if len(password) < 8:
        return jsonify({"message": "Password must be at least 8 characters."}), 400

    db = get_db()
    exists = db.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if exists and exists["deleted_at"] is None:
        return jsonify({"message": "Email already registered."}), 409

    if exists and exists["deleted_at"] is not None:
        db.execute(
            """
            UPDATE users
            SET first_name = ?, last_name = ?, password_hash = ?, role = ?, deleted_at = NULL, created_at = ?
            WHERE id = ?
            """,
            (
                first_name,
                last_name,
                generate_password_hash(password),
                role,
                datetime.now(timezone.utc).isoformat(),
                exists["id"],
            ),
        )
        db.commit()
        user_row = db.execute("SELECT * FROM users WHERE id = ?", (exists["id"],)).fetchone()
        token = issue_token(user_row)
        return jsonify({"token": token, "user": serialize_user(user_row)}), 201

    user_id = f"U-{int(datetime.now(timezone.utc).timestamp())}"
    db.execute(
        """
        INSERT INTO users (id, first_name, last_name, email, password_hash, role, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            first_name,
            last_name,
            email,
            generate_password_hash(password),
            role,
            datetime.now(timezone.utc).isoformat(),
        ),
    )
    log_auth_event("register", user_id, email)
    db.commit()

    user_row = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    token = issue_token(user_row)
    return jsonify({"token": token, "user": serialize_user(user_row)}), 201


@app.post("/api/auth/login")
def login():
    body = request.get_json(silent=True) or {}
    email = str(body.get("email", "")).strip().lower()
    password = str(body.get("password", ""))

    if not email or not password:
        return jsonify({"message": "Email and password are required."}), 400

    db = get_db()
    user_row = db.execute("SELECT * FROM users WHERE email = ? AND deleted_at IS NULL", (email,)).fetchone()
    if not user_row or not check_password_hash(user_row["password_hash"], password):
        return jsonify({"message": "Invalid email or password."}), 401

    token = issue_token(user_row)
    return jsonify({"token": token, "user": serialize_user(user_row)})


@app.get("/api/auth/me")
@auth_required()
def me():
    db = get_db()
    user_row = db.execute("SELECT * FROM users WHERE id = ? AND deleted_at IS NULL", (g.current_user["id"],)).fetchone()
    if not user_row:
        return jsonify({"message": "User not found."}), 404
    return jsonify({"user": serialize_user(user_row)})


@app.get("/api/auth/users")
@auth_required([ROLE_ADMIN])
def list_users():
    db = get_db()
    rows = db.execute("SELECT * FROM users WHERE deleted_at IS NULL ORDER BY created_at DESC").fetchall()
    return jsonify([serialize_user(row) for row in rows])


@app.put("/api/auth/users/<user_id>")
@auth_required([ROLE_ADMIN])
def update_user(user_id):
    body = request.get_json(silent=True) or {}
    role = str(body.get("role", "")).strip().lower()
    if role not in VALID_ROLES:
        return jsonify({"message": "Invalid role. Use patient, doctor or admin."}), 400

    db = get_db()
    row = db.execute("SELECT * FROM users WHERE id = ? AND deleted_at IS NULL", (user_id,)).fetchone()
    if not row:
        return jsonify({"message": "User not found."}), 404

    db.execute("UPDATE users SET role = ? WHERE id = ?", (role, user_id))
    log_auth_event("update-role", user_id, role)
    db.commit()
    updated = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return jsonify({"user": serialize_user(updated)})


@app.delete("/api/auth/users/<user_id>")
@auth_required([ROLE_ADMIN])
def delete_user(user_id):
    db = get_db()
    row = db.execute("SELECT * FROM users WHERE id = ? AND deleted_at IS NULL", (user_id,)).fetchone()
    if not row:
        return jsonify({"message": "User not found."}), 404

    db.execute("UPDATE users SET deleted_at = ? WHERE id = ?", (datetime.now(timezone.utc).isoformat(), user_id))
    log_auth_event("soft-delete", user_id, row["email"])
    db.commit()
    return ("", 204)


@app.get("/api/auth/audit")
@auth_required([ROLE_ADMIN])
def list_auth_audit():
    rows = get_db().execute("SELECT * FROM auth_audit_logs ORDER BY created_at DESC LIMIT 200").fetchall()
    return jsonify(
        [
            {
                "id": row["id"],
                "action": row["action"],
                "targetId": row["target_id"],
                "payload": row["payload"],
                "actorId": row["actor_id"],
                "createdAt": row["created_at"],
            }
            for row in rows
        ]
    )


@app.route("/api/patients", defaults={"path": ""}, methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
@app.route("/api/patients/<path:path>", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
@auth_required([ROLE_PATIENT, ROLE_DOCTOR, ROLE_ADMIN])
def patients(path):
    return proxy_request("patients", path)


@app.route("/api/doctors", defaults={"path": ""}, methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
@app.route("/api/doctors/<path:path>", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
@auth_required([ROLE_PATIENT, ROLE_DOCTOR, ROLE_ADMIN])
def doctors(path):
    return proxy_request("doctors", path)


@app.route("/api/appointments", defaults={"path": ""}, methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
@app.route("/api/appointments/<path:path>", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
@auth_required([ROLE_PATIENT, ROLE_DOCTOR, ROLE_ADMIN])
def appointments(path):
    return proxy_request("appointments", path)


@app.route("/api/billing", defaults={"path": ""}, methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
@app.route("/api/billing/<path:path>", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
@auth_required([ROLE_PATIENT, ROLE_DOCTOR, ROLE_ADMIN])
def billing(path):
    return proxy_request("billing", path)


if __name__ == "__main__":
    init_auth_db()
    app.run(host="0.0.0.0", port=5000, debug=True)
