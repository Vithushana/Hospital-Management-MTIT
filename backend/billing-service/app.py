from flask import Flask, jsonify

app = Flask(__name__)


@app.get("/health")
def health():
    return jsonify({"service": "billing-service", "status": "UP"})


@app.get("/")
def get_bills():
    return jsonify([
        {"id": "B-701", "patientId": "P-101", "amount": 2500},
        {"id": "B-702", "patientId": "P-102", "amount": 1800},
    ])


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5004, debug=True)
