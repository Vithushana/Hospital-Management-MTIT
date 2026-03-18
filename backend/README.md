# Python Microservices Backend

This backend contains 4 services and 1 API Gateway using Python Flask.

## Ports

- API Gateway: 5000
- Patient Service: 5001
- Doctor Service: 5002
- Appointment Service: 5003
- Billing Service: 5004

## Install

From backend folder:

```bash
pip install -r requirements.txt
```

## Run

Option 1: Run all services in separate PowerShell windows:

```powershell
./run-all.ps1
```

Option 2: Run one by one (each in separate terminal):

```bash
cd patient-service && python app.py
cd doctor-service && python app.py
cd appointment-service && python app.py
cd billing-service && python app.py
cd api-gateway && python app.py
```

## Gateway Endpoints

- GET http://localhost:5000/health
- GET http://localhost:5000/api/patients/health
- GET http://localhost:5000/api/doctors/health
- GET http://localhost:5000/api/appointments/health
- GET http://localhost:5000/api/billing/health
- GET http://localhost:5000/api/patients
- GET http://localhost:5000/api/doctors
- GET http://localhost:5000/api/appointments
- GET http://localhost:5000/api/billing

## Auth Endpoints

- POST http://localhost:5000/api/auth/login
- POST http://localhost:5000/api/auth/register
- GET http://localhost:5000/api/auth/me
- GET http://localhost:5000/api/auth/users (admin)
- PUT http://localhost:5000/api/auth/users/{id} (admin)
- DELETE http://localhost:5000/api/auth/users/{id} (admin, soft delete)
- GET http://localhost:5000/api/auth/audit (admin)

## Patient CRUD (Persistent)

- GET http://localhost:5000/api/patients
- GET http://localhost:5000/api/patients/{id}
- POST http://localhost:5000/api/patients
- PUT http://localhost:5000/api/patients/{id}
- DELETE http://localhost:5000/api/patients/{id} (soft delete)

## Doctor CRUD (Persistent)

- GET http://localhost:5000/api/doctors
- GET http://localhost:5000/api/doctors/{id}
- POST http://localhost:5000/api/doctors
- PUT http://localhost:5000/api/doctors/{id}
- DELETE http://localhost:5000/api/doctors/{id} (soft delete)

## Appointment CRUD + Audit

- GET http://localhost:5000/api/appointments
- GET http://localhost:5000/api/appointments/{id}
- POST http://localhost:5000/api/appointments
- PUT http://localhost:5000/api/appointments/{id}
- DELETE http://localhost:5000/api/appointments/{id} (soft delete)
- GET http://localhost:5000/api/appointments/audit

## Note

Frontend UI/theme is unchanged. Only backend was created.
