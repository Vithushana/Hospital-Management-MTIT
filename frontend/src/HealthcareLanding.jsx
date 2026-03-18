import { useEffect, useMemo, useRef, useState } from "react";

const GATEWAY_BASE_URL = "http://localhost:5000";
const SESSION_STORAGE_KEY = "hc_active_user_v2";
const TOKEN_STORAGE_KEY = "hc_jwt_token_v2";

const DEMO_CREDENTIALS = {
  patient: "demo@healthcare.com / Demo@1234",
  doctor: "doctor@healthcare.com / Doctor@1234",
  admin: "admin@healthcare.com / Admin@1234",
};

const FEATURES = [
  {
    title: "Primary Care",
    desc: "Comprehensive wellness checkups and preventative care tailored to your health goals.",
  },
  {
    title: "Specialist Network",
    desc: "Access to certified specialists across every major discipline of medicine.",
  },
  {
    title: "Secure Records",
    desc: "Your reports, appointments, and prescriptions are private and always accessible.",
  },
];

const STATS = [
  { value: "98%", label: "Patient Satisfaction" },
  { value: "200+", label: "Certified Specialists" },
  { value: "50K+", label: "Patients Served" },
  { value: "24/7", label: "Support Available" },
];

const ROLE_MENUS = {
  patient: [
    { key: "dashboard", label: "Dashboard", icon: "home" },
    { key: "doctors", label: "Doctor List", icon: "doctor" },
    { key: "appointments", label: "My Appointments", icon: "calendar" },
    { key: "billing", label: "Billing", icon: "billing" },
    { key: "notifications", label: "Notifications", icon: "bell" },
    { key: "livecare", label: "Live Care", icon: "live" },
  ],
  doctor: [
    { key: "dashboard", label: "Dashboard", icon: "home" },
    { key: "patients", label: "Patient List", icon: "patient" },
    { key: "appointments", label: "Appointments", icon: "calendar" },
    { key: "notifications", label: "Notifications", icon: "bell" },
    { key: "livecare", label: "Live Care", icon: "live" },
  ],
  admin: [
    { key: "dashboard", label: "Dashboard", icon: "home" },
    { key: "doctors", label: "Doctor List", icon: "doctor" },
    { key: "patients", label: "Patient List", icon: "patient" },
    { key: "appointments", label: "Appointment Details", icon: "calendar" },
    { key: "billing", label: "Billing", icon: "billing" },
    { key: "users", label: "User Management", icon: "users" },
    { key: "audits", label: "Audit Logs", icon: "audit" },
    { key: "notifications", label: "Notifications", icon: "bell" },
    { key: "livecare", label: "Live Care", icon: "live" },
  ],
};

const ICONS = {
  home: "🏠",
  doctor: "🩺",
  patient: "🧑",
  calendar: "📅",
  billing: "💳",
  users: "👥",
  audit: "🧾",
  bell: "🔔",
  live: "🗺️",
  edit: "✏️",
  delete: "🗑️",
  save: "💾",
};

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=DM+Sans:wght@300;400;500;600;700&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'DM Sans', sans-serif; color: #1a2e44; background: #f7fbfc; }
  button, input, select, textarea { font-family: inherit; }

  .nav { position: fixed; top: 0; left: 0; right: 0; z-index: 100; display: flex; align-items: center; justify-content: space-between; padding: 0 5%; height: 68px; background: rgba(255,255,255,0.95); border-bottom: 1px solid rgba(13,154,170,0.1); backdrop-filter: blur(10px); }
  .nav-logo { font-family: 'Playfair Display', serif; font-size: 1.3rem; color: #0d9aaa; font-weight: 700; }
  .nav-logo span { color: #1a2e44; }
  .nav-actions { display: flex; align-items: center; gap: 0.7rem; }
  .nav-login { background: transparent; color: #0d9aaa; border: 2px solid #0d9aaa; padding: 0.4rem 1.1rem; border-radius: 999px; font-weight: 600; cursor: pointer; }
  .nav-login:hover { background: #0d9aaa; color: #fff; }
  .nav-cta { background: #0d9aaa; color: #fff; border: none; padding: 0.52rem 1.2rem; border-radius: 999px; font-weight: 600; cursor: pointer; }
  .nav-cta:hover { background: #0a7a89; }

  .hero { min-height: 94vh; padding: 108px 5% 56px; display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; align-items: center; background: linear-gradient(120deg, #e5f6f8 0%, #f7fbfc 48%, #fff 100%); }
  .hero h1 { font-family: 'Playfair Display', serif; font-size: clamp(2rem, 4vw, 3.1rem); line-height: 1.2; color: #1a2e44; }
  .hero h1 em { color: #0d9aaa; font-style: normal; }
  .hero p { color: #617487; line-height: 1.7; margin-top: 1rem; max-width: 520px; }
  .hero-actions { display: flex; flex-wrap: wrap; gap: 0.8rem; margin-top: 1.5rem; }
  .btn-primary { border: none; background: #f5a623; color: #fff; border-radius: 999px; padding: 0.72rem 1.6rem; font-weight: 700; cursor: pointer; }
  .btn-primary:hover { background: #e0941a; }
  .btn-secondary { border: 2px solid #0d9aaa; color: #0d9aaa; background: transparent; border-radius: 999px; padding: 0.62rem 1.5rem; font-weight: 700; cursor: pointer; }
  .btn-secondary:hover { background: #0d9aaa; color: #fff; }
  .hero-art { min-height: 340px; border-radius: 28px; background: linear-gradient(135deg, #0d9aaa, #0a7a89); position: relative; box-shadow: 0 24px 48px rgba(13,154,170,0.22); }
  .hero-card { position: absolute; right: 1rem; bottom: 1rem; background: #fff; border-radius: 14px; padding: 0.85rem 1rem; min-width: 180px; box-shadow: 0 10px 28px rgba(26,46,68,0.15); }
  .hero-card p { margin: 0; color: #6b7a8d; font-size: 0.75rem; }
  .hero-card strong { color: #1a2e44; font-size: 0.92rem; }

  .stats { background: #1a2e44; padding: 3.1rem 5%; }
  .stats-grid { max-width: 980px; margin: 0 auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.1rem; text-align: center; }
  .stat-value { font-family: 'Playfair Display', serif; font-size: 2.1rem; color: #f5a623; }
  .stat-label { color: rgba(255,255,255,0.68); font-size: 0.82rem; margin-top: 0.25rem; }

  .section { padding: 4.2rem 5%; }
  .section-head { text-align: center; margin-bottom: 2rem; }
  .section-tag { display: inline-block; background: #e5f6f8; color: #0d9aaa; border-radius: 999px; padding: 0.35rem 0.8rem; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; }
  .section-head h2 { margin-top: 0.8rem; font-family: 'Playfair Display', serif; font-size: clamp(1.5rem, 2.8vw, 2.2rem); }
  .section-head h2 em { color: #0d9aaa; font-style: normal; }
  .feature-grid { max-width: 1020px; margin: 0 auto; display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
  .feature-card { border: 1px solid rgba(13,154,170,0.14); border-radius: 18px; background: #fff; padding: 1.2rem; }
  .feature-card h3 { font-family: 'Playfair Display', serif; font-size: 1.06rem; }
  .feature-card p { margin-top: 0.5rem; color: #66778a; line-height: 1.65; font-size: 0.9rem; }

  .auth-panel { padding: 3.5rem 5%; }
  .auth-card { max-width: 880px; margin: 0 auto; border: 1px solid rgba(13,154,170,0.14); border-radius: 22px; background: #fff; box-shadow: 0 14px 38px rgba(13,154,170,0.1); padding: 1.7rem; text-align: center; }
  .auth-card h3 { font-family: 'Playfair Display', serif; font-size: clamp(1.3rem, 2.8vw, 1.9rem); }
  .auth-card p { margin-top: 0.55rem; color: #66778a; }
  .auth-row { margin-top: 1rem; display: flex; justify-content: center; gap: 0.7rem; flex-wrap: wrap; }

  .modal-overlay { position: fixed; inset: 0; z-index: 200; display: flex; align-items: center; justify-content: center; padding: 1rem; background: rgba(26,46,68,0.56); }
  .modal { width: min(460px, 100%); background: #fff; border-radius: 22px; overflow: hidden; box-shadow: 0 30px 80px rgba(13,154,170,0.22), 0 12px 30px rgba(0,0,0,0.12); }
  .modal-header { background: linear-gradient(135deg, #0d9aaa, #0a7a89); color: #fff; padding: 1.7rem 1.5rem 1.3rem; position: relative; }
  .modal-close { position: absolute; top: 0.8rem; right: 0.8rem; border: none; width: 30px; height: 30px; border-radius: 50%; background: rgba(255,255,255,0.2); color: #fff; cursor: pointer; }
  .modal-header h3 { font-family: 'Playfair Display', serif; font-size: 1.48rem; }
  .modal-header p { margin-top: 0.3rem; font-size: 0.84rem; color: rgba(255,255,255,0.83); }
  .tabs { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid #e8f2f5; }
  .tab-btn { border: none; background: transparent; padding: 0.82rem; cursor: pointer; font-weight: 700; color: #627587; }
  .tab-btn.active { color: #0d9aaa; border-bottom: 2px solid #0d9aaa; }
  .modal-body { padding: 1.3rem 1.4rem 1.5rem; }
  .form-group { margin-bottom: 0.95rem; }
  .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
  .form-label { display: block; font-size: 0.78rem; font-weight: 700; color: #1a2e44; margin-bottom: 0.33rem; }
  .form-input { width: 100%; border: 1.5px solid #dde8ef; border-radius: 10px; padding: 0.62rem 0.82rem; background: #f7fbfc; color: #1a2e44; }
  .form-input:focus { outline: none; border-color: #0d9aaa; box-shadow: 0 0 0 3px rgba(13,154,170,0.1); background: #fff; }
  .form-input.err { border-color: #e53e3e; }
  .form-error { color: #e53e3e; font-size: 0.74rem; margin-top: 0.2rem; }
  .form-hint { color: #6b7a8d; font-size: 0.73rem; margin-top: 0.25rem; }
  .btn-form { width: 100%; border: none; border-radius: 999px; background: linear-gradient(135deg, #0d9aaa, #0a7a89); color: #fff; padding: 0.76rem; font-weight: 700; cursor: pointer; margin-top: 0.35rem; }
  .btn-form:disabled { opacity: 0.75; cursor: not-allowed; }
  .mini-note { margin-top: 0.8rem; background: #f7fbfc; border: 1px dashed #bfd4df; border-radius: 9px; padding: 0.62rem; font-size: 0.73rem; color: #5f7588; line-height: 1.5; }

  .app-wrap { min-height: 100vh; background: #f2f9fb; }
  .app-header { position: sticky; top: 0; z-index: 120; background: #fff; border-bottom: 1px solid #deebf1; padding: 0.9rem 1.4rem; display: flex; align-items: center; justify-content: space-between; gap: 0.8rem; }
  .app-header h2 { font-family: 'Playfair Display', serif; font-size: 1.28rem; color: #1a2e44; }
  .app-header p { font-size: 0.82rem; color: #627587; margin-top: 0.2rem; }
  .app-logout { border: 1px solid rgba(13,154,170,0.3); background: #fff; color: #0d9aaa; border-radius: 10px; padding: 0.48rem 0.8rem; font-weight: 700; cursor: pointer; }
  .app-logout:hover { background: #e7f4f8; }

  .app-shell { display: grid; grid-template-columns: 240px 1fr; min-height: calc(100vh - 66px); }
  .app-side { background: #fff; border-right: 1px solid #deebf1; padding: 1rem 0.8rem; }
  .side-title { font-size: 0.72rem; letter-spacing: 0.08em; text-transform: uppercase; color: #7d8ea0; font-weight: 700; padding: 0 0.45rem 0.55rem; }
  .menu-list { display: grid; gap: 0.35rem; }
  .menu-btn { width: 100%; text-align: left; border: 1px solid transparent; background: transparent; padding: 0.56rem 0.6rem; border-radius: 10px; color: #334b62; cursor: pointer; font-weight: 600; }
  .menu-btn span { display: inline-flex; align-items: center; gap: 0.45rem; }
  .menu-btn.active { background: #0d9aaa; color: #fff; box-shadow: 0 10px 24px rgba(13,154,170,0.24); }
  .menu-btn:not(.active):hover { border-color: #d7e6ee; background: #f7fbfc; }

  .app-main { padding: 1.15rem 1.2rem 1.4rem; }
  .view-title { font-family: 'Playfair Display', serif; font-size: clamp(1.4rem, 2.3vw, 1.9rem); color: #1a2e44; }
  .view-sub { margin-top: 0.26rem; color: #627587; font-size: 0.86rem; }
  .alert { margin-top: 0.85rem; background: #fff7ed; border: 1px solid #f3cf9a; color: #915300; border-radius: 10px; padding: 0.62rem 0.8rem; font-size: 0.84rem; }
  .alert.info { background: #edf8ff; border-color: #b9deff; color: #0a4f87; }

  .kpi-grid { margin-top: 1rem; display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.7rem; }
  .kpi { background: #fff; border: 1px solid #deebf1; border-radius: 14px; padding: 0.86rem 0.92rem; }
  .kpi .val { font-family: 'Playfair Display', serif; font-size: 1.55rem; color: #0d9aaa; }
  .kpi .lbl { margin-top: 0.18rem; font-size: 0.72rem; color: #6a7b8d; letter-spacing: 0.04em; text-transform: uppercase; }

  .header-bell { position: relative; border: 1px solid rgba(13,154,170,0.3); background: #fff; color: #0d9aaa; border-radius: 10px; padding: 0.46rem 0.68rem; font-weight: 700; cursor: pointer; }
  .header-badge { position: absolute; top: -6px; right: -6px; min-width: 19px; height: 19px; border-radius: 999px; background: #f5a623; color: #fff; font-size: 0.66rem; font-weight: 700; display: flex; align-items: center; justify-content: center; padding: 0 5px; }

  .notif-list { display: grid; gap: 0.55rem; margin-top: 0.9rem; }
  .notif-item { border: 1px solid #e1edf3; background: #fff; border-radius: 11px; padding: 0.68rem 0.75rem; }
  .notif-item.unread { border-color: #7ed0dc; background: #f4fcfe; }
  .notif-item h5 { font-size: 0.88rem; color: #1a2e44; }
  .notif-item p { margin-top: 0.25rem; color: #5f7588; font-size: 0.79rem; }
  .notif-meta { margin-top: 0.3rem; font-size: 0.72rem; color: #7a8da0; }

  .live-grid { margin-top: 0.9rem; display: grid; grid-template-columns: 1.08fr 1fr; gap: 0.8rem; }
  .map-wrap { width: 100%; min-height: 330px; border: 0; border-radius: 12px; }
  .clinic-list { display: grid; gap: 0.45rem; margin-top: 0.7rem; }
  .clinic-item { border: 1px solid #e3edf3; border-radius: 10px; padding: 0.58rem 0.65rem; background: #f9fcfd; }
  .clinic-item strong { display: block; color: #1a2e44; font-size: 0.85rem; }
  .clinic-item span { color: #63788b; font-size: 0.76rem; }

  .chat-box { border: 1px solid #ddeaf1; border-radius: 12px; background: #fff; display: grid; grid-template-rows: 1fr auto; min-height: 330px; }
  .chat-scroll { padding: 0.75rem; display: grid; gap: 0.48rem; overflow-y: auto; max-height: 280px; }
  .bubble { max-width: 92%; border-radius: 10px; padding: 0.52rem 0.62rem; font-size: 0.8rem; line-height: 1.5; }
  .bubble.user { justify-self: end; background: #0d9aaa; color: #fff; }
  .bubble.bot { justify-self: start; background: #eef8fb; color: #284359; border: 1px solid #d2e8f0; }
  .chat-input { border-top: 1px solid #e7f0f5; padding: 0.55rem; display: grid; grid-template-columns: 1fr auto; gap: 0.45rem; }
  .chat-send { border: none; border-radius: 9px; padding: 0.5rem 0.78rem; background: #0d9aaa; color: #fff; font-weight: 700; cursor: pointer; }
  .chat-send:disabled { opacity: 0.72; cursor: not-allowed; }

    .filter-advanced { margin-top: 0.62rem; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.5rem; align-items: center; }
    .export-tools { margin-top: 0.65rem; display: flex; justify-content: flex-end; gap: 0.48rem; flex-wrap: wrap; }
    .btn-export { border: 1px solid #c8e0ea; background: #fff; color: #20506d; border-radius: 8px; padding: 0.35rem 0.62rem; font-size: 0.76rem; cursor: pointer; font-weight: 700; }
    .btn-export:hover { background: #eef8fb; }
  .unique-grid { margin-top: 0.9rem; display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.7rem; }
    .chart-grid { margin-top: 0.85rem; display: grid; grid-template-columns: 1.2fr 1fr; gap: 0.8rem; }
    .chart-card { border: 1px solid #deebf1; border-radius: 12px; background: #fff; padding: 0.7rem; }
    .chart-title { font-size: 0.82rem; font-weight: 700; color: #233a52; margin-bottom: 0.45rem; }
    .chart-canvas { width: 100%; height: 170px; border: 1px solid #e8f1f5; border-radius: 10px; background: #fbfeff; }
    .bar-list { display: grid; gap: 0.42rem; }
    .bar-row { display: grid; grid-template-columns: 70px 1fr 38px; gap: 0.45rem; align-items: center; font-size: 0.77rem; color: #3f5871; }
    .bar-track { height: 10px; border-radius: 999px; background: #edf5f9; overflow: hidden; }
    .bar-fill { height: 100%; background: linear-gradient(135deg, #0d9aaa, #3aaec0); border-radius: 999px; }
  .unique-card { border: 1px solid #deebf1; border-radius: 12px; background: #fff; padding: 0.72rem; }
  .unique-card h5 { font-size: 0.84rem; color: #1f3348; }
  .unique-card p { margin-top: 0.22rem; color: #627587; font-size: 0.76rem; }

  .grid-2 { margin-top: 0.95rem; display: grid; grid-template-columns: 1.2fr 1fr; gap: 0.85rem; }
  .card { background: #fff; border: 1px solid #deebf1; border-radius: 14px; overflow: hidden; }
  .card-head { padding: 0.8rem 0.9rem; border-bottom: 1px solid #e8f1f5; display: flex; align-items: center; justify-content: space-between; }
  .card-head h4 { font-size: 0.95rem; color: #1a2e44; font-weight: 700; }
  .pill { background: #e8f4f8; color: #0d9aaa; font-size: 0.71rem; border-radius: 999px; padding: 0.25rem 0.5rem; font-weight: 700; }
  .card-body { padding: 0.82rem 0.9rem; }

  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; min-width: 600px; }
  th, td { text-align: left; font-size: 0.83rem; border-bottom: 1px solid #edf3f6; padding: 0.56rem 0.45rem; }
  th { color: #5f7487; text-transform: uppercase; font-size: 0.72rem; letter-spacing: 0.04em; }
  td { color: #1f3348; }

  .actions { display: inline-flex; gap: 0.35rem; }
  .btn-icon { border: 1px solid #d4e6ee; background: #fff; border-radius: 8px; padding: 0.28rem 0.42rem; font-size: 0.76rem; cursor: pointer; color: #35516a; }
  .btn-icon:hover { background: #eef7fa; }
  .btn-icon.danger { border-color: #f1c3c3; color: #ac2c2c; }
  .btn-icon.danger:hover { background: #fff3f3; }

  .table-tools { margin-top: 0.9rem; display: grid; grid-template-columns: 1fr auto auto; gap: 0.5rem; align-items: center; }
  .pagination { margin-top: 0.72rem; display: flex; justify-content: flex-end; align-items: center; gap: 0.42rem; flex-wrap: wrap; }
  .page-info { font-size: 0.76rem; color: #617486; margin-right: 0.2rem; }
  .btn-page { border: 1px solid #d4e6ee; background: #fff; color: #35516a; border-radius: 8px; padding: 0.32rem 0.52rem; font-size: 0.76rem; cursor: pointer; }
  .btn-page:disabled { opacity: 0.6; cursor: not-allowed; }

  .mini-list { display: grid; gap: 0.55rem; }
  .mini-item { border: 1px solid #e4edf2; border-radius: 10px; background: #f8fcfd; padding: 0.6rem 0.65rem; }
  .mini-item strong { color: #1a2e44; font-size: 0.88rem; display: block; }
  .mini-item span { color: #627587; font-size: 0.78rem; }

  .book-form { display: grid; gap: 0.66rem; }
  .book-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.64rem; }
  .book-msg { margin-top: 0.5rem; border-radius: 8px; padding: 0.5rem 0.65rem; font-size: 0.78rem; color: #276749; background: #f0fff4; border: 1px solid #bde6cd; }

  .footer { background: #1a2e44; color: rgba(255,255,255,0.4); text-align: center; padding: 1.35rem 1rem; font-size: 0.78rem; }

  @media (max-width: 1080px) {
    .kpi-grid { grid-template-columns: repeat(2, 1fr); }
    .grid-2 { grid-template-columns: 1fr; }
    .live-grid { grid-template-columns: 1fr; }
    .unique-grid { grid-template-columns: 1fr 1fr; }
    .chart-grid { grid-template-columns: 1fr; }
    .filter-advanced { grid-template-columns: 1fr 1fr; }
  }
  @media (max-width: 920px) {
    .hero { grid-template-columns: 1fr; }
    .stats-grid { grid-template-columns: repeat(2, 1fr); }
    .feature-grid { grid-template-columns: 1fr; }
    .app-shell { grid-template-columns: 1fr; }
    .app-side { border-right: none; border-bottom: 1px solid #deebf1; }
    .menu-list { grid-template-columns: 1fr 1fr; }
  }
  @media (max-width: 640px) {
    .form-row { grid-template-columns: 1fr; }
    .book-row { grid-template-columns: 1fr; }
    .menu-list { grid-template-columns: 1fr; }
    .kpi-grid { grid-template-columns: 1fr; }
    .unique-grid { grid-template-columns: 1fr; }
    .filter-advanced { grid-template-columns: 1fr; }
  }
`;

const safeParse = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const CLINICS = [
  { id: "C-1", name: "HealthCare Central", area: "Anna Nagar", eta: "8 mins" },
  { id: "C-2", name: "HealthCare South", area: "Velachery", eta: "14 mins" },
  { id: "C-3", name: "HealthCare West", area: "Porur", eta: "18 mins" },
];

const buildBotReply = (message, context) => {
  const text = message.toLowerCase();
  if (text.includes("appointment") || text.includes("book")) {
    return `You currently have ${context.appointments} appointments. Use the Appointment Details page to create a new booking instantly.`;
  }
  if (text.includes("doctor") || text.includes("specialist")) {
    return `There are ${context.doctors} doctors active in the network. You can filter by speciality from Doctor List.`;
  }
  if (text.includes("bill") || text.includes("payment")) {
    return `Billing module currently has ${context.billing} records. If you need invoice support, contact billing desk in Live Care.`;
  }
  if (text.includes("hello") || text.includes("hi")) {
    return "Hello. I can help with booking, doctor availability, billing status, and nearby clinics.";
  }
  return "I can assist with appointments, doctors, billing, and nearby clinic guidance. Try asking: 'show appointments' or 'nearest clinic'.";
};

const browserNotify = async (title, body) => {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission === "granted") {
    new Notification(title, { body });
    return;
  }
  if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      new Notification(title, { body });
    }
  }
};

const escapeCsvValue = (value) => {
  const text = String(value ?? "");
  if (text.includes('"') || text.includes(",") || text.includes("\n")) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

const downloadCsv = (fileName, headers, rows) => {
  const csv = [headers.join(","), ...rows.map((row) => headers.map((h) => escapeCsvValue(row[h])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const downloadPdfLikeReport = (title, headers, rows) => {
  const printWindow = window.open("", "_blank", "width=980,height=700");
  if (!printWindow) return;
  const tableHead = headers.map((h) => `<th>${h}</th>`).join("");
  const tableRows = rows
    .map((row) => `<tr>${headers.map((h) => `<td>${String(row[h] ?? "-")}</td>`).join("")}</tr>`)
    .join("");
  printWindow.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #17324a; }
          h2 { margin: 0 0 6px; }
          p { margin: 0 0 16px; color: #4d667c; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #d9e6ef; padding: 8px; font-size: 12px; text-align: left; }
          th { background: #edf6fb; }
        </style>
      </head>
      <body>
        <h2>${title}</h2>
        <p>Generated at: ${new Date().toLocaleString()}</p>
        <table>
          <thead><tr>${tableHead}</tr></thead>
          <tbody>${tableRows || `<tr><td colspan="${headers.length}">No data</td></tr>`}</tbody>
        </table>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
};

const toDateOnly = (value) => {
  const text = String(value || "").trim();
  if (!text) return "";
  return text.slice(0, 10);
};

const buildRecentTrend = (appointments) => {
  const days = 7;
  const buckets = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    buckets.push({ key, label: key.slice(5), count: 0 });
  }
  const indexMap = new Map(buckets.map((item, idx) => [item.key, idx]));
  appointments.forEach((item) => {
    const key = toDateOnly(item.time);
    if (!indexMap.has(key)) return;
    const idx = indexMap.get(key);
    buckets[idx].count += 1;
  });
  return buckets;
};

const buildRoleMix = (appointments) => {
  const base = { patient: 0, doctor: 0, admin: 0, unknown: 0 };
  appointments.forEach((item) => {
    const role = String(item.createdByRole || "").toLowerCase();
    if (role === "patient" || role === "doctor" || role === "admin") {
      base[role] += 1;
    } else {
      base.unknown += 1;
    }
  });
  return [
    { label: "patient", value: base.patient },
    { label: "doctor", value: base.doctor },
    { label: "admin", value: base.admin },
    { label: "unknown", value: base.unknown },
  ];
};

function AuthModal({ defaultTab, onClose, onLogin, onRegister }) {
  const [tab, setTab] = useState(defaultTab);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [login, setLogin] = useState({ email: "", password: "" });
  const [reg, setReg] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirm: "",
    role: "patient",
  });

  const switchTab = (next) => {
    setTab(next);
    setErrors({});
    setSuccess("");
  };

  const validate = () => {
    const e = {};
    if (tab === "login") {
      if (!login.email) e.email = "Email is required";
      if (!login.password) e.password = "Password is required";
    } else {
      if (!reg.firstName.trim()) e.firstName = "First name is required";
      if (!reg.lastName.trim()) e.lastName = "Last name is required";
      if (!reg.email.trim()) e.email = "Email is required";
      if (!reg.password) e.password = "Password is required";
      if (reg.password.length < 8) e.password = "Minimum 8 characters";
      if (reg.password !== reg.confirm) e.confirm = "Passwords do not match";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setLoading(true);
    setErrors((prev) => ({ ...prev, submit: "" }));

    if (tab === "login") {
      const result = await onLogin(login.email.trim(), login.password);
      setLoading(false);
      if (!result.ok) {
        setErrors((prev) => ({ ...prev, submit: result.message }));
        return;
      }
      setSuccess(`Welcome ${result.user.name}`);
      setTimeout(() => onClose(), 500);
      return;
    }

    const result = await onRegister({
      firstName: reg.firstName.trim(),
      lastName: reg.lastName.trim(),
      email: reg.email.trim(),
      password: reg.password,
      role: reg.role,
    });
    setLoading(false);
    if (!result.ok) {
      setErrors((prev) => ({ ...prev, submit: result.message }));
      return;
    }
    setSuccess(`Account created for ${result.user.role}`);
    setTimeout(() => onClose(), 500);
  };

  const Err = ({ field }) => (errors[field] ? <div className="form-error">{errors[field]}</div> : null);

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <button className="modal-close" onClick={onClose} type="button">x</button>
          <h3>{tab === "login" ? "Sign In" : "Create Account"}</h3>
          <p>{tab === "login" ? "Access your healthcare workspace" : "Register with your access role"}</p>
        </div>

        <div className="tabs">
          <button className={`tab-btn${tab === "login" ? " active" : ""}`} onClick={() => switchTab("login")} type="button">Sign In</button>
          <button className={`tab-btn${tab === "register" ? " active" : ""}`} onClick={() => switchTab("register")} type="button">Create Account</button>
        </div>

        <div className="modal-body">
          {success && <div className="book-msg">{success}</div>}

          {tab === "login" ? (
            <>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  className={`form-input${errors.email ? " err" : ""}`}
                  value={login.email}
                  onChange={(e) => setLogin((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="you@example.com"
                  type="email"
                />
                <Err field="email" />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  className={`form-input${errors.password ? " err" : ""}`}
                  value={login.password}
                  onChange={(e) => setLogin((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder="Enter password"
                  type="password"
                />
                <Err field="password" />
              </div>
            </>
          ) : (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    className={`form-input${errors.firstName ? " err" : ""}`}
                    value={reg.firstName}
                    onChange={(e) => setReg((prev) => ({ ...prev, firstName: e.target.value }))}
                    placeholder="John"
                  />
                  <Err field="firstName" />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    className={`form-input${errors.lastName ? " err" : ""}`}
                    value={reg.lastName}
                    onChange={(e) => setReg((prev) => ({ ...prev, lastName: e.target.value }))}
                    placeholder="Doe"
                  />
                  <Err field="lastName" />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  className={`form-input${errors.email ? " err" : ""}`}
                  value={reg.email}
                  onChange={(e) => setReg((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="you@example.com"
                  type="email"
                />
                <Err field="email" />
              </div>

              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-input" value={reg.role} onChange={(e) => setReg((prev) => ({ ...prev, role: e.target.value }))}>
                  <option value="patient">Patient</option>
                  <option value="doctor">Doctor</option>
                  <option value="admin">Admin</option>
                </select>
                <div className="form-hint">Role decides your dashboard pages after login.</div>
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  className={`form-input${errors.password ? " err" : ""}`}
                  value={reg.password}
                  onChange={(e) => setReg((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder="Minimum 8 characters"
                  type="password"
                />
                <Err field="password" />
              </div>

              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input
                  className={`form-input${errors.confirm ? " err" : ""}`}
                  value={reg.confirm}
                  onChange={(e) => setReg((prev) => ({ ...prev, confirm: e.target.value }))}
                  placeholder="Repeat password"
                  type="password"
                />
                <Err field="confirm" />
              </div>
            </>
          )}

          <Err field="submit" />
          <button className="btn-form" onClick={submit} type="button" disabled={loading}>
            {loading ? "Please wait..." : tab === "login" ? "Sign In" : "Create Account"}
          </button>

          <div className="mini-note">
            Demo logins:
            <br />Patient: {DEMO_CREDENTIALS.patient}
            <br />Doctor: {DEMO_CREDENTIALS.doctor}
            <br />Admin: {DEMO_CREDENTIALS.admin}
          </div>
        </div>
      </div>
    </div>
  );
}

function LandingView({ onLoginClick, onRegisterClick }) {
  return (
    <>
      <nav className="nav">
        <div className="nav-logo">Health<span>Care</span></div>
        <div className="nav-actions">
          <button className="nav-login" onClick={onLoginClick}>Sign In</button>
          <button className="nav-cta" onClick={onRegisterClick}>Register</button>
        </div>
      </nav>

      <section className="hero">
        <div>
          <h1>Making Health Care<br /><em>Better Together</em></h1>
          <p>
            Real-world patient workflows with secure authentication, role-based access,
            persistent appointments, and a clean healthcare-first user experience.
          </p>
          <div className="hero-actions">
            <button className="btn-primary" onClick={onRegisterClick}>Get Started</button>
            <button className="btn-secondary" onClick={onLoginClick}>Existing User Login</button>
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-card">
            <p>Next Available</p>
            <strong>Today 2:30 PM</strong>
          </div>
        </div>
      </section>

      <section className="stats">
        <div className="stats-grid">
          {STATS.map((s) => (
            <div key={s.label}>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div className="section-tag">Our Services</div>
          <h2>Care Designed Around <em>You</em></h2>
        </div>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div className="feature-card" key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <h3>Sign in and get redirected to your dedicated dashboard</h3>
          <p>After login, you will be moved to role-based pages with separate UI for each module.</p>
          <div className="auth-row">
            <button className="nav-login" onClick={onLoginClick}>Sign In</button>
            <button className="nav-cta" onClick={onRegisterClick}>Create Account</button>
          </div>
        </div>
      </section>

      <footer className="footer">Copyright 2026 HealthCare. All rights reserved.</footer>
    </>
  );
}

function DashboardView({ user, data }) {
  return (
    <>
      <h3 className="view-title">Welcome {user.name}</h3>
      <p className="view-sub">Role: {user.role}. This is your dedicated workspace.</p>

      <div className="kpi-grid">
        <div className="kpi"><div className="val">{data.patients.length}</div><div className="lbl">Patients</div></div>
        <div className="kpi"><div className="val">{data.doctors.length}</div><div className="lbl">Doctors</div></div>
        <div className="kpi"><div className="val">{data.appointments.length}</div><div className="lbl">Appointments</div></div>
        <div className="kpi"><div className="val">{data.billing.length}</div><div className="lbl">Billing</div></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><h4>Upcoming Appointments</h4><span className="pill">Live</span></div>
          <div className="card-body">
            <div className="mini-list">
              {data.appointments.slice(0, 5).map((a) => (
                <div className="mini-item" key={`${a.id}-${a.time}`}>
                  <strong>{a.id} - {a.time}</strong>
                  <span>{a.patientId} with {a.doctorId}</span>
                </div>
              ))}
              {!data.appointments.length && <div className="mini-item"><span>No appointments found.</span></div>}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h4>Quick Access</h4><span className="pill">Role Ready</span></div>
          <div className="card-body">
            <div className="mini-list">
              <div className="mini-item"><strong>Dashboard</strong><span>Overview of all health operations.</span></div>
              <div className="mini-item"><strong>Appointments</strong><span>Track and manage booking lifecycle.</span></div>
              <div className="mini-item"><strong>Secure Access</strong><span>JWT based authentication and role control.</span></div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function TableView({ title, subtitle, columns, rows, searchKeys = [], filterKey = "", filterOptions = [], pageSize = 6 }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchQuery = !q || searchKeys.some((k) => String(row[k] ?? "").toLowerCase().includes(q));
      const matchFilter = filter === "all" || !filterKey || String(row[filterKey] ?? "").toLowerCase() === filter.toLowerCase();
      return matchQuery && matchFilter;
    });
  }, [rows, query, filter, filterKey, searchKeys]);

  useEffect(() => {
    setPage(1);
  }, [query, filter, rows.length]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const pageRows = filtered.slice(start, start + pageSize);

  return (
    <>
      <h3 className="view-title">{title}</h3>
      <p className="view-sub">{subtitle}</p>

      <div className="table-tools">
        <input
          className="form-input"
          placeholder={`Search ${title.toLowerCase()}...`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {filterKey ? (
          <select className="form-input" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All</option>
            {filterOptions.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        ) : <div />}
        <button className="app-logout" type="button" onClick={() => { setQuery(""); setFilter("all"); }}>Reset</button>
      </div>

      <div className="card" style={{ marginTop: "1rem" }}>
        <div className="card-head"><h4>{title}</h4><span className="pill">Live Data</span></div>
        <div className="card-body table-wrap">
          <table>
            <thead>
              <tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {pageRows.length ? pageRows.map((row, idx) => (
                <tr key={`${idx}-${columns[0]}`}>
                  {columns.map((c) => <td key={`${idx}-${c}`}>{row[c] ?? "-"}</td>)}
                </tr>
              )) : (
                <tr>
                  <td colSpan={columns.length}>No records available.</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="pagination">
            <span className="page-info">Page {safePage} / {totalPages} - {filtered.length} items</span>
            <button className="btn-page" type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
            <button className="btn-page" type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
          </div>
        </div>
      </div>
    </>
  );
}

function AppointmentsView({ user, data, booking, setBooking, onCreate, onEditStart, onDelete, editTarget, onUpdate, onCancelEdit, bookMsg }) {
  const [query, setQuery] = useState("");
  const [filterBy, setFilterBy] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.appointments.filter((a) => {
      const matchesQuery = !q || [a.id, a.patientId, a.doctorId, a.time, a.notes].some((v) => String(v || "").toLowerCase().includes(q));
      const matchesFilter = filterBy === "all" || a.createdByRole === filterBy;
      return matchesQuery && matchesFilter;
    });
  }, [data.appointments, query, filterBy]);

  useEffect(() => {
    setPage(1);
  }, [query, filterBy, data.appointments.length]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <>
      <h3 className="view-title">Appointment Details</h3>
      <p className="view-sub">Create and review appointments. Changes are persisted in backend database.</p>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><h4>Appointment List</h4><span className="pill">Persistent</span></div>
          <div className="card-body table-wrap">
            <div className="table-tools" style={{ marginTop: "0" }}>
              <input className="form-input" placeholder="Search appointments..." value={query} onChange={(e) => setQuery(e.target.value)} />
              <select className="form-input" value={filterBy} onChange={(e) => setFilterBy(e.target.value)}>
                <option value="all">All creators</option>
                <option value="admin">admin</option>
                <option value="doctor">doctor</option>
                <option value="patient">patient</option>
              </select>
              <button className="app-logout" type="button" onClick={() => { setQuery(""); setFilterBy("all"); }}>Reset</button>
            </div>

            <table>
              <thead>
                <tr>
                  <th>Id</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Time</th>
                  <th>Created By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.length ? pageRows.map((a) => (
                  <tr key={`${a.id}-${a.time}`}>
                    <td>{a.id}</td>
                    <td>{a.patientId}</td>
                    <td>{a.doctorId}</td>
                    <td>{a.time}</td>
                    <td>{a.createdByRole || "-"}</td>
                    <td>
                      <div className="actions">
                        <button className="btn-icon" type="button" onClick={() => onEditStart(a)}>{ICONS.edit} Edit</button>
                        <button className="btn-icon danger" type="button" onClick={() => onDelete(a.id)}>{ICONS.delete} Delete</button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6}>No appointment records available.</td>
                  </tr>
                )}
              </tbody>
            </table>

            <div className="pagination">
              <span className="page-info">Page {safePage} / {totalPages} - {filtered.length} items</span>
              <button className="btn-page" type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
              <button className="btn-page" type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h4>{editTarget ? "Update Appointment" : user.role === "patient" ? "Book Appointment" : "Create Appointment"}</h4><span className="pill">CRUD API</span></div>
          <div className="card-body">
            <form className="book-form" onSubmit={editTarget ? onUpdate : onCreate}>
              <select className="form-input" value={booking.patientId} onChange={(e) => setBooking((p) => ({ ...p, patientId: e.target.value }))} required>
                <option value="">Select patient</option>
                {data.patients.map((p) => <option key={p.id} value={p.id}>{p.id} - {p.name}</option>)}
              </select>
              <select className="form-input" value={booking.doctorId} onChange={(e) => setBooking((p) => ({ ...p, doctorId: e.target.value }))} required>
                <option value="">Select doctor</option>
                {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.id} - {d.name}</option>)}
              </select>
              <div className="book-row">
                <input className="form-input" type="date" value={booking.date} onChange={(e) => setBooking((p) => ({ ...p, date: e.target.value }))} required />
                <input className="form-input" type="time" value={booking.time} onChange={(e) => setBooking((p) => ({ ...p, time: e.target.value }))} required />
              </div>
              <textarea className="form-input" rows={3} placeholder="Notes (optional)" value={booking.notes} onChange={(e) => setBooking((p) => ({ ...p, notes: e.target.value }))} />
              <button className="btn-form" type="submit">{editTarget ? `${ICONS.save} Update Appointment` : `${ICONS.save} Save Appointment`}</button>
              {editTarget && <button className="app-logout" type="button" onClick={onCancelEdit}>Cancel Edit</button>}
            </form>
            {bookMsg && <div className="book-msg">{bookMsg}</div>}
          </div>
        </div>
      </div>
    </>
  );
}

function UsersManagementView({ users, onRoleChange, onDelete }) {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const matchesQuery = !q || [u.id, u.name, u.email, u.role].some((v) => String(v || "").toLowerCase().includes(q));
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      return matchesQuery && matchesRole;
    });
  }, [users, query, roleFilter]);

  useEffect(() => {
    setPage(1);
  }, [query, roleFilter, users.length]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <>
      <h3 className="view-title">User Management</h3>
      <p className="view-sub">Admin CRUD for roles and accounts.</p>
      <div className="card" style={{ marginTop: "1rem" }}>
        <div className="card-head"><h4>Registered Users</h4><span className="pill">Admin</span></div>
        <div className="card-body table-wrap">
          <div className="table-tools" style={{ marginTop: "0" }}>
            <input className="form-input" placeholder="Search users..." value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="form-input" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="all">All roles</option>
              <option value="patient">patient</option>
              <option value="doctor">doctor</option>
              <option value="admin">admin</option>
            </select>
            <button className="app-logout" type="button" onClick={() => { setQuery(""); setRoleFilter("all"); }}>Reset</button>
          </div>

          <table>
            <thead>
              <tr>
                <th>Id</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length ? pageRows.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <select className="form-input" value={u.role} onChange={(e) => onRoleChange(u.id, e.target.value)}>
                      <option value="patient">patient</option>
                      <option value="doctor">doctor</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td>
                    <button className="btn-icon danger" type="button" onClick={() => onDelete(u.id)}>{ICONS.delete} Delete</button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5}>No users available.</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="pagination">
            <span className="page-info">Page {safePage} / {totalPages} - {filtered.length} items</span>
            <button className="btn-page" type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
            <button className="btn-page" type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
          </div>
        </div>
      </div>
    </>
  );
}

function PatientCrudView({ rows, form, setForm, editId, onCreate, onUpdate, onEditStart, onDelete, onCancel }) {
  const [query, setQuery] = useState("");
  const [genderFilter, setGenderFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesQuery = !q || [r.name, r.email, r.phone, r.id].some((v) => String(v || "").toLowerCase().includes(q));
      const matchesGender = genderFilter === "all" || r.gender === genderFilter;
      return matchesQuery && matchesGender;
    });
  }, [rows, query, genderFilter]);

  useEffect(() => {
    setPage(1);
  }, [query, genderFilter, rows.length]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <>
      <h3 className="view-title">Patient List</h3>
      <p className="view-sub">Persistent patient CRUD with archive-safe delete and searchable records.</p>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><h4>Patients</h4><span className="pill">CRUD</span></div>
          <div className="card-body">
            <div className="table-tools">
              <input className="form-input" placeholder="Search patients..." value={query} onChange={(e) => setQuery(e.target.value)} />
              <select className="form-input" value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)}>
                <option value="all">All genders</option>
                <option value="male">male</option>
                <option value="female">female</option>
                <option value="other">other</option>
              </select>
              <button className="app-logout" type="button" onClick={() => { setQuery(""); setGenderFilter("all"); }}>Reset</button>
            </div>

            <div className="table-wrap" style={{ marginTop: "0.7rem" }}>
              <table>
                <thead>
                  <tr>
                    <th>Id</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Gender</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length ? pageRows.map((r) => (
                    <tr key={r.id}>
                      <td>{r.id}</td>
                      <td>{r.name}</td>
                      <td>{r.email}</td>
                      <td>{r.phone}</td>
                      <td>{r.gender}</td>
                      <td>
                        <div className="actions">
                          <button className="btn-icon" type="button" onClick={() => onEditStart(r)}>{ICONS.edit} Edit</button>
                          <button className="btn-icon danger" type="button" onClick={() => onDelete(r.id)}>{ICONS.delete} Delete</button>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={6}>No patient records.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span className="page-info">Page {safePage} / {totalPages} - {filtered.length} items</span>
              <button className="btn-page" type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
              <button className="btn-page" type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h4>{editId ? "Update Patient" : "Create Patient"}</h4><span className="pill">Form</span></div>
          <div className="card-body">
            <form className="book-form" onSubmit={editId ? onUpdate : onCreate}>
              <input className="form-input" placeholder="Full name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
              <input className="form-input" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required />
              <input className="form-input" placeholder="Phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} required />
              <select className="form-input" value={form.gender} onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}>
                <option value="male">male</option>
                <option value="female">female</option>
                <option value="other">other</option>
              </select>
              <button className="btn-form" type="submit">{editId ? `${ICONS.save} Update Patient` : `${ICONS.save} Create Patient`}</button>
              {editId && <button className="app-logout" type="button" onClick={onCancel}>Cancel Edit</button>}
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

function DoctorCrudView({ rows, form, setForm, editId, onCreate, onUpdate, onEditStart, onDelete, onCancel }) {
  const [query, setQuery] = useState("");
  const [specFilter, setSpecFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const specialities = useMemo(() => Array.from(new Set(rows.map((r) => r.speciality).filter(Boolean))), [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesQuery = !q || [r.name, r.email, r.phone, r.speciality, r.id].some((v) => String(v || "").toLowerCase().includes(q));
      const matchesSpec = specFilter === "all" || r.speciality === specFilter;
      return matchesQuery && matchesSpec;
    });
  }, [rows, query, specFilter]);

  useEffect(() => {
    setPage(1);
  }, [query, specFilter, rows.length]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <>
      <h3 className="view-title">Doctor List</h3>
      <p className="view-sub">Persistent doctor CRUD with speciality filters and archive-safe delete.</p>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><h4>Doctors</h4><span className="pill">CRUD</span></div>
          <div className="card-body">
            <div className="table-tools">
              <input className="form-input" placeholder="Search doctors..." value={query} onChange={(e) => setQuery(e.target.value)} />
              <select className="form-input" value={specFilter} onChange={(e) => setSpecFilter(e.target.value)}>
                <option value="all">All specialities</option>
                {specialities.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <button className="app-logout" type="button" onClick={() => { setQuery(""); setSpecFilter("all"); }}>Reset</button>
            </div>

            <div className="table-wrap" style={{ marginTop: "0.7rem" }}>
              <table>
                <thead>
                  <tr>
                    <th>Id</th>
                    <th>Name</th>
                    <th>Speciality</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length ? pageRows.map((r) => (
                    <tr key={r.id}>
                      <td>{r.id}</td>
                      <td>{r.name}</td>
                      <td>{r.speciality}</td>
                      <td>{r.email}</td>
                      <td>{r.phone}</td>
                      <td>
                        <div className="actions">
                          <button className="btn-icon" type="button" onClick={() => onEditStart(r)}>{ICONS.edit} Edit</button>
                          <button className="btn-icon danger" type="button" onClick={() => onDelete(r.id)}>{ICONS.delete} Delete</button>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={6}>No doctor records.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span className="page-info">Page {safePage} / {totalPages} - {filtered.length} items</span>
              <button className="btn-page" type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
              <button className="btn-page" type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h4>{editId ? "Update Doctor" : "Create Doctor"}</h4><span className="pill">Form</span></div>
          <div className="card-body">
            <form className="book-form" onSubmit={editId ? onUpdate : onCreate}>
              <input className="form-input" placeholder="Doctor name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
              <input className="form-input" placeholder="Speciality" value={form.speciality} onChange={(e) => setForm((p) => ({ ...p, speciality: e.target.value }))} required />
              <input className="form-input" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required />
              <input className="form-input" placeholder="Phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} required />
              <input className="form-input" placeholder="Availability" value={form.availability} onChange={(e) => setForm((p) => ({ ...p, availability: e.target.value }))} required />
              <button className="btn-form" type="submit">{editId ? `${ICONS.save} Update Doctor` : `${ICONS.save} Create Doctor`}</button>
              {editId && <button className="app-logout" type="button" onClick={onCancel}>Cancel Edit</button>}
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

function AuditLogsView({ logs }) {
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((l) => {
      const matchesQ = !q || [l.source, l.action, l.targetId, l.payload, l.actorId, l.createdAt].some((v) => String(v || "").toLowerCase().includes(q));
      const matchesSource = sourceFilter === "all" || l.source === sourceFilter;
      return matchesQ && matchesSource;
    });
  }, [logs, query, sourceFilter]);

  useEffect(() => {
    setPage(1);
  }, [query, sourceFilter, logs.length]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <>
      <h3 className="view-title">Audit Logs</h3>
      <p className="view-sub">Soft delete trails and change history for users and appointments.</p>

      <div className="card" style={{ marginTop: "1rem" }}>
        <div className="card-head"><h4>Audit Stream</h4><span className="pill">Compliance</span></div>
        <div className="card-body table-wrap">
          <div className="table-tools" style={{ marginTop: "0" }}>
            <input className="form-input" placeholder="Search logs..." value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="form-input" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
              <option value="all">All sources</option>
              <option value="auth">auth</option>
              <option value="appointments">appointments</option>
            </select>
            <button className="app-logout" type="button" onClick={() => { setQuery(""); setSourceFilter("all"); }}>Reset</button>
          </div>

          <table style={{ marginTop: "0.7rem" }}>
            <thead>
              <tr>
                <th>Source</th>
                <th>Action</th>
                <th>Target</th>
                <th>Actor</th>
                <th>Payload</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length ? pageRows.map((l) => (
                <tr key={`${l.source}-${l.id}`}>
                  <td>{l.source}</td>
                  <td>{l.action}</td>
                  <td>{l.targetId}</td>
                  <td>{l.actorId || "system"}</td>
                  <td>{l.payload || "-"}</td>
                  <td>{l.createdAt}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={6}>No logs available.</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="pagination">
            <span className="page-info">Page {safePage} / {totalPages} - {filtered.length} items</span>
            <button className="btn-page" type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
            <button className="btn-page" type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
          </div>
        </div>
      </div>
    </>
  );
}

function NotificationsView({ notifications, onMarkAllRead }) {
  return (
    <>
      <h3 className="view-title">Notifications</h3>
      <p className="view-sub">Live updates from bookings, sync, and service events.</p>

      <div style={{ marginTop: "0.8rem" }}>
        <button className="app-logout" type="button" onClick={onMarkAllRead}>Mark All As Read</button>
      </div>

      <div className="notif-list">
        {notifications.length ? notifications.map((n) => (
          <div className={`notif-item${n.read ? "" : " unread"}`} key={n.id}>
            <h5>{n.title}</h5>
            <p>{n.message}</p>
            <div className="notif-meta">{n.time}</div>
          </div>
        )) : (
          <div className="notif-item"><p>No notifications yet.</p></div>
        )}
      </div>
    </>
  );
}

function LiveCareView({ chatMessages, chatInput, setChatInput, onChatSend, chatBusy }) {
  return (
    <>
      <h3 className="view-title">Live Care</h3>
      <p className="view-sub">Real-time doctor assistance and nearby clinic mapping.</p>

      <div className="live-grid">
        <div className="card">
          <div className="card-head"><h4>Nearby Clinics (Live Map)</h4><span className="pill">Map</span></div>
          <div className="card-body">
            <iframe
              title="live-map"
              className="map-wrap"
              src="https://www.openstreetmap.org/export/embed.html?bbox=80.18%2C12.90%2C80.30%2C13.07&layer=mapnik"
            />

            <div className="clinic-list">
              {CLINICS.map((clinic) => (
                <div className="clinic-item" key={clinic.id}>
                  <strong>{clinic.name}</strong>
                  <span>{clinic.area} - ETA {clinic.eta}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h4>Doctor Channel Assistant</h4><span className="pill">Chat</span></div>
          <div className="card-body">
            <div className="chat-box">
              <div className="chat-scroll">
                {chatMessages.map((m) => (
                  <div className={`bubble ${m.role}`} key={m.id}>{m.text}</div>
                ))}
              </div>
              <form
                className="chat-input"
                onSubmit={(e) => {
                  e.preventDefault();
                  onChatSend();
                }}
              >
                <input
                  className="form-input"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask about appointments, billing, doctors..."
                />
                <button className="chat-send" type="submit" disabled={chatBusy}>{chatBusy ? "..." : "Send"}</button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function AppShell({ user, data, users, auditLogs, page, setPage, onLogout, portalError, onReload, loading, booking, setBooking, onCreate, onEditStart, onDeleteAppointment, editTarget, onUpdate, onCancelEdit, patientForm, setPatientForm, patientEditId, onCreatePatient, onUpdatePatient, onEditPatient, onDeletePatient, onCancelPatientEdit, doctorForm, setDoctorForm, doctorEditId, onCreateDoctor, onUpdateDoctor, onEditDoctor, onDeleteDoctor, onCancelDoctorEdit, onUserRoleChange, onUserDelete, bookMsg, notifications, unreadCount, onOpenNotifications, onMarkAllRead, chatMessages, chatInput, setChatInput, onChatSend, chatBusy }) {
  const menu = ROLE_MENUS[user.role] || ROLE_MENUS.patient;

  return (
    <div className="app-wrap">
      <div className="app-header">
        <div>
          <h2>HealthCare Workspace</h2>
          <p>Logged in as {user.name} ({user.role})</p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button className="header-bell" onClick={onOpenNotifications} type="button">
            Alerts
            {unreadCount > 0 && <span className="header-badge">{unreadCount}</span>}
          </button>
          <button className="app-logout" onClick={onReload} type="button">{loading ? "Refreshing..." : "Refresh"}</button>
          <button className="app-logout" onClick={onLogout} type="button">Sign Out</button>
        </div>
      </div>

      <div className="app-shell">
        <aside className="app-side">
          <div className="side-title">Navigation</div>
          <div className="menu-list">
            {menu.map((item) => (
              <button key={item.key} className={`menu-btn${page === item.key ? " active" : ""}`} onClick={() => setPage(item.key)} type="button">
                <span>{ICONS[item.icon]} {item.label}</span>
              </button>
            ))}
          </div>
        </aside>

        <main className="app-main">
          {portalError && <div className="alert">{portalError}</div>}

          {page === "dashboard" && <DashboardView user={user} data={data} />}

          {page === "dashboard" && (
            <div className="unique-grid">
              <div className="unique-card">
                <h5>Patient Service</h5>
                <p>Profile health trends and personalized care reminders are available.</p>
              </div>
              <div className="unique-card">
                <h5>Doctor Service</h5>
                <p>Speciality smart matching and doctor channel instant support enabled.</p>
              </div>
              <div className="unique-card">
                <h5>Appointment Service</h5>
                <p>Real-time booking persistence with auto-sync notifications is active.</p>
              </div>
              <div className="unique-card">
                <h5>Billing Service</h5>
                <p>Secure transaction records with role-aware visibility by module.</p>
              </div>
              <div className="unique-card">
                <h5>Gateway Security</h5>
                <p>JWT authentication and role-based route protection across services.</p>
              </div>
              <div className="unique-card">
                <h5>Live Care</h5>
                <p>Clinic map and doctor chatbot assistant for instant navigation support.</p>
              </div>
            </div>
          )}

          {page === "patients" && (
            <PatientCrudView
              rows={data.patients}
              form={patientForm}
              setForm={setPatientForm}
              editId={patientEditId}
              onCreate={onCreatePatient}
              onUpdate={onUpdatePatient}
              onEditStart={onEditPatient}
              onDelete={onDeletePatient}
              onCancel={onCancelPatientEdit}
            />
          )}

          {page === "doctors" && (
            <DoctorCrudView
              rows={data.doctors}
              form={doctorForm}
              setForm={setDoctorForm}
              editId={doctorEditId}
              onCreate={onCreateDoctor}
              onUpdate={onUpdateDoctor}
              onEditStart={onEditDoctor}
              onDelete={onDeleteDoctor}
              onCancel={onCancelDoctorEdit}
            />
          )}

          {page === "billing" && (
            <TableView
              title="Billing"
              subtitle="Dedicated billing page for payment records."
              columns={["id", "patientId", "amount"]}
              rows={data.billing}
              searchKeys={["id", "patientId", "amount"]}
              filterKey=""
            />
          )}

          {page === "users" && (
            <UsersManagementView
              users={users}
              onRoleChange={onUserRoleChange}
              onDelete={onUserDelete}
            />
          )}

          {page === "audits" && (
            <AuditLogsView logs={auditLogs} />
          )}

          {page === "appointments" && (
            <AppointmentsView
              user={user}
              data={data}
              booking={booking}
              setBooking={setBooking}
              onCreate={onCreate}
              onEditStart={onEditStart}
              onDelete={onDeleteAppointment}
              editTarget={editTarget}
              onUpdate={onUpdate}
              onCancelEdit={onCancelEdit}
              bookMsg={bookMsg}
            />
          )}

          {page === "notifications" && (
            <NotificationsView notifications={notifications} onMarkAllRead={onMarkAllRead} />
          )}

          {page === "livecare" && (
            <LiveCareView
              chatMessages={chatMessages}
              chatInput={chatInput}
              setChatInput={setChatInput}
              onChatSend={onChatSend}
              chatBusy={chatBusy}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function HealthcareLanding() {
  const [modal, setModal] = useState(null);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [page, setPage] = useState("dashboard");
  const [loading, setLoading] = useState(false);
  const [portalError, setPortalError] = useState("");
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [bookMsg, setBookMsg] = useState("");
  const [editTarget, setEditTarget] = useState(null);
  const [patientEditId, setPatientEditId] = useState(null);
  const [doctorEditId, setDoctorEditId] = useState(null);
  const [patientForm, setPatientForm] = useState({ name: "", email: "", phone: "", gender: "male" });
  const [doctorForm, setDoctorForm] = useState({ name: "", speciality: "", email: "", phone: "", availability: "Mon-Fri 09:00-17:00" });
  const [notifications, setNotifications] = useState([]);
  const [chatMessages, setChatMessages] = useState([
    { id: "b1", role: "bot", text: "Welcome to Doctor Channel. Ask me about appointments, doctors, billing, or nearby clinics." },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [data, setData] = useState({ patients: [], doctors: [], appointments: [], billing: [] });
  const [booking, setBooking] = useState({ patientId: "", doctorId: "", date: "", time: "", notes: "" });
  const previousAppointmentIdsRef = useRef([]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const pushNotification = async (title, message) => {
    const item = {
      id: `N-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      title,
      message,
      read: false,
      time: new Date().toLocaleString(),
    };
    setNotifications((prev) => [item, ...prev].slice(0, 50));
    await browserNotify(title, message);
  };

  useEffect(() => {
    const savedUser = safeParse(SESSION_STORAGE_KEY, null);
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY) || "";
    if (savedUser && savedToken) {
      setUser(savedUser);
      setToken(savedToken);
      setPage("dashboard");
    }
  }, []);

  const authHeaders = useMemo(() => (token ? { Authorization: `Bearer ${token}` } : {}), [token]);

  const api = async (path, options = {}, skipAuth = false) => {
    const response = await fetch(`${GATEWAY_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(skipAuth ? {} : authHeaders),
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      let message = `${path} failed (${response.status})`;
      try {
        const payload = await response.json();
        if (payload.message) message = payload.message;
      } catch {
        // ignore parse error
      }
      throw new Error(message);
    }

    if (response.status === 204) return null;
    return response.json();
  };

  const applyAuth = (payload) => {
    setUser(payload.user);
    setToken(payload.token);
    setPage("dashboard");
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload.user));
    localStorage.setItem(TOKEN_STORAGE_KEY, payload.token);
  };

  const doLogin = async (email, password) => {
    try {
      const payload = await api(
        "/api/auth/login",
        { method: "POST", body: JSON.stringify({ email, password }) },
        true
      );
      applyAuth(payload);
      return { ok: true, user: payload.user };
    } catch (error) {
      return { ok: false, message: error.message || "Login failed" };
    }
  };

  const doRegister = async ({ firstName, lastName, email, password, role }) => {
    try {
      const payload = await api(
        "/api/auth/register",
        { method: "POST", body: JSON.stringify({ firstName, lastName, email, password, role }) },
        true
      );
      applyAuth(payload);
      return { ok: true, user: payload.user };
    } catch (error) {
      return { ok: false, message: error.message || "Registration failed" };
    }
  };

  const loadWorkspace = async () => {
    if (!token) return;
    setLoading(true);
    setPortalError("");
    try {
      const [patientsRes, doctorsRes, appointmentsRes, billingRes] = await Promise.allSettled([
        api("/api/patients"),
        api("/api/doctors"),
        api("/api/appointments"),
        api("/api/billing"),
      ]);

      const patients = patientsRes.status === "fulfilled" ? patientsRes.value : [];
      const doctors = doctorsRes.status === "fulfilled" ? doctorsRes.value : [];
      const appointments = appointmentsRes.status === "fulfilled" ? appointmentsRes.value : [];
      const billing = billingRes.status === "fulfilled" ? billingRes.value : [];

      setData({ patients, doctors, appointments, billing });

      const failed = [patientsRes, doctorsRes, appointmentsRes, billingRes].filter((r) => r.status === "rejected");
      if (failed.length > 0) {
        setPortalError("Some services failed to fetch. Showing available data.");
      }

      const currentIds = appointments.map((a) => a.id);
      const previousIds = previousAppointmentIdsRef.current;
      if (previousIds.length > 0) {
        const newlyAdded = currentIds.filter((id) => !previousIds.includes(id));
        if (newlyAdded.length > 0) {
          await pushNotification("New Appointment Update", `${newlyAdded.length} new appointment update(s) received.`);
        }
      }
      previousAppointmentIdsRef.current = currentIds;

      if (!booking.patientId && patients.length) setBooking((prev) => ({ ...prev, patientId: patients[0].id }));
      if (!booking.doctorId && doctors.length) setBooking((prev) => ({ ...prev, doctorId: doctors[0].id }));

      if (user?.role === "admin") {
        try {
          const [allUsers, authAudit, appointmentAudit] = await Promise.all([
            api("/api/auth/users"),
            api("/api/auth/audit"),
            api("/api/appointments/audit"),
          ]);
          setUsers(allUsers);
          setAuditLogs([
            ...authAudit.map((l) => ({ ...l, source: "auth" })),
            ...appointmentAudit.map((l) => ({ ...l, source: "appointments", actorId: "system" })),
          ].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))));
        } catch {
          setUsers([]);
          setAuditLogs([]);
        }
      } else {
        setUsers([]);
        setAuditLogs([]);
      }
    } catch (error) {
      setPortalError(error.message || "Unable to connect to backend services.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || !token) return;
    loadWorkspace();
  }, [user, token]);

  useEffect(() => {
    if (!user || !token) return undefined;
    const interval = setInterval(() => {
      loadWorkspace();
    }, 20000);
    return () => clearInterval(interval);
  }, [user, token]);

  const doLogout = () => {
    setUser(null);
    setToken("");
    setPage("dashboard");
    setUsers([]);
    setAuditLogs([]);
    setPortalError("");
    setBookMsg("");
    setEditTarget(null);
    setPatientEditId(null);
    setDoctorEditId(null);
    setPatientForm({ name: "", email: "", phone: "", gender: "male" });
    setDoctorForm({ name: "", speciality: "", email: "", phone: "", availability: "Mon-Fri 09:00-17:00" });
    setNotifications([]);
    setChatMessages([
      { id: "b1", role: "bot", text: "Welcome to Doctor Channel. Ask me about appointments, doctors, billing, or nearby clinics." },
    ]);
    setChatInput("");
    setData({ patients: [], doctors: [], appointments: [], billing: [] });
    previousAppointmentIdsRef.current = [];
    localStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  };

  const createPatient = async (e) => {
    e.preventDefault();
    try {
      const created = await api("/api/patients", {
        method: "POST",
        body: JSON.stringify(patientForm),
      });
      setData((prev) => ({ ...prev, patients: [created, ...prev.patients] }));
      setPatientForm({ name: "", email: "", phone: "", gender: "male" });
      await pushNotification("Patient Created", `${created.name} added successfully.`);
    } catch (error) {
      setPortalError(error.message || "Unable to create patient.");
    }
  };

  const editPatient = (item) => {
    setPatientEditId(item.id);
    setPatientForm({
      name: item.name || "",
      email: item.email || "",
      phone: item.phone || "",
      gender: item.gender || "male",
    });
  };

  const cancelPatientEdit = () => {
    setPatientEditId(null);
    setPatientForm({ name: "", email: "", phone: "", gender: "male" });
  };

  const updatePatient = async (e) => {
    e.preventDefault();
    if (!patientEditId) return;
    try {
      const updated = await api(`/api/patients/${patientEditId}`, {
        method: "PUT",
        body: JSON.stringify(patientForm),
      });
      setData((prev) => ({ ...prev, patients: prev.patients.map((p) => (p.id === patientEditId ? updated : p)) }));
      await pushNotification("Patient Updated", `${updated.name} updated.`);
      cancelPatientEdit();
    } catch (error) {
      setPortalError(error.message || "Unable to update patient.");
    }
  };

  const deletePatient = async (id) => {
    try {
      await api(`/api/patients/${id}`, { method: "DELETE" });
      setData((prev) => ({ ...prev, patients: prev.patients.filter((p) => p.id !== id) }));
      if (patientEditId === id) cancelPatientEdit();
      await pushNotification("Patient Deleted", `Patient ${id} archived.`);
    } catch (error) {
      setPortalError(error.message || "Unable to delete patient.");
    }
  };

  const createDoctor = async (e) => {
    e.preventDefault();
    try {
      const created = await api("/api/doctors", {
        method: "POST",
        body: JSON.stringify(doctorForm),
      });
      setData((prev) => ({ ...prev, doctors: [created, ...prev.doctors] }));
      setDoctorForm({ name: "", speciality: "", email: "", phone: "", availability: "Mon-Fri 09:00-17:00" });
      await pushNotification("Doctor Created", `${created.name} added.`);
    } catch (error) {
      setPortalError(error.message || "Unable to create doctor.");
    }
  };

  const editDoctor = (item) => {
    setDoctorEditId(item.id);
    setDoctorForm({
      name: item.name || "",
      speciality: item.speciality || "",
      email: item.email || "",
      phone: item.phone || "",
      availability: item.availability || "Mon-Fri 09:00-17:00",
    });
  };

  const cancelDoctorEdit = () => {
    setDoctorEditId(null);
    setDoctorForm({ name: "", speciality: "", email: "", phone: "", availability: "Mon-Fri 09:00-17:00" });
  };

  const updateDoctor = async (e) => {
    e.preventDefault();
    if (!doctorEditId) return;
    try {
      const updated = await api(`/api/doctors/${doctorEditId}`, {
        method: "PUT",
        body: JSON.stringify(doctorForm),
      });
      setData((prev) => ({ ...prev, doctors: prev.doctors.map((d) => (d.id === doctorEditId ? updated : d)) }));
      await pushNotification("Doctor Updated", `${updated.name} updated.`);
      cancelDoctorEdit();
    } catch (error) {
      setPortalError(error.message || "Unable to update doctor.");
    }
  };

  const deleteDoctor = async (id) => {
    try {
      await api(`/api/doctors/${id}`, { method: "DELETE" });
      setData((prev) => ({ ...prev, doctors: prev.doctors.filter((d) => d.id !== id) }));
      if (doctorEditId === id) cancelDoctorEdit();
      await pushNotification("Doctor Deleted", `Doctor ${id} archived.`);
    } catch (error) {
      setPortalError(error.message || "Unable to delete doctor.");
    }
  };

  const createAppointment = async (e) => {
    e.preventDefault();
    if (!booking.patientId || !booking.doctorId || !booking.date || !booking.time) {
      setBookMsg("Please fill all required fields.");
      return;
    }

    try {
      const created = await api("/api/appointments", {
        method: "POST",
        body: JSON.stringify({
          patientId: booking.patientId,
          doctorId: booking.doctorId,
          date: booking.date,
          time: booking.time,
          notes: booking.notes,
        }),
      });

      setData((prev) => ({ ...prev, appointments: [created, ...prev.appointments] }));
      setBookMsg("Appointment saved successfully.");
      await pushNotification("Booking Confirmed", `Appointment ${created.id} has been saved successfully.`);
      setBooking((prev) => ({ ...prev, date: "", time: "", notes: "" }));
      setEditTarget(null);
      setPage("appointments");
    } catch (error) {
      setBookMsg(error.message || "Unable to save appointment.");
    }
  };

  const startEditAppointment = (appointment) => {
    const parts = String(appointment.time || "").split(" ");
    const date = parts[0] || "";
    const time = parts[1] || "";
    setEditTarget(appointment.id);
    setBooking({
      patientId: appointment.patientId,
      doctorId: appointment.doctorId,
      date,
      time,
      notes: appointment.notes || "",
    });
    setBookMsg(`Editing ${appointment.id}`);
  };

  const cancelEditAppointment = () => {
    setEditTarget(null);
    setBookMsg("Edit cancelled.");
    setBooking((prev) => ({ ...prev, date: "", time: "", notes: "" }));
  };

  const updateAppointment = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      const updated = await api(`/api/appointments/${editTarget}`, {
        method: "PUT",
        body: JSON.stringify({
          patientId: booking.patientId,
          doctorId: booking.doctorId,
          date: booking.date,
          time: booking.time,
          notes: booking.notes,
        }),
      });
      setData((prev) => ({
        ...prev,
        appointments: prev.appointments.map((item) => (item.id === editTarget ? updated : item)),
      }));
      setBookMsg(`Appointment ${editTarget} updated.`);
      await pushNotification("Appointment Updated", `Appointment ${editTarget} updated successfully.`);
      setEditTarget(null);
      setBooking((prev) => ({ ...prev, date: "", time: "", notes: "" }));
    } catch (error) {
      setBookMsg(error.message || "Unable to update appointment.");
    }
  };

  const deleteAppointment = async (appointmentId) => {
    try {
      await api(`/api/appointments/${appointmentId}`, { method: "DELETE" });
      setData((prev) => ({
        ...prev,
        appointments: prev.appointments.filter((item) => item.id !== appointmentId),
      }));
      if (editTarget === appointmentId) {
        setEditTarget(null);
      }
      setBookMsg(`Appointment ${appointmentId} deleted.`);
      await pushNotification("Appointment Deleted", `Appointment ${appointmentId} removed.`);
    } catch (error) {
      setBookMsg(error.message || "Unable to delete appointment.");
    }
  };

  const updateUserRole = async (userId, role) => {
    try {
      const response = await api(`/api/auth/users/${userId}`, {
        method: "PUT",
        body: JSON.stringify({ role }),
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? response.user : u)));
      await pushNotification("User Updated", `User ${userId} role changed to ${role}.`);
    } catch (error) {
      setPortalError(error.message || "Unable to update user role.");
    }
  };

  const deleteUser = async (userId) => {
    try {
      await api(`/api/auth/users/${userId}`, { method: "DELETE" });
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      await pushNotification("User Deleted", `User ${userId} removed successfully.`);
    } catch (error) {
      setPortalError(error.message || "Unable to delete user.");
    }
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const openNotifications = () => {
    setPage("notifications");
    markAllRead();
  };

  const sendChat = async () => {
    const text = chatInput.trim();
    if (!text || chatBusy) return;

    const userMessage = { id: `u-${Date.now()}`, role: "user", text };
    setChatMessages((prev) => [...prev, userMessage]);
    setChatInput("");
    setChatBusy(true);

    const reply = buildBotReply(text, {
      doctors: data.doctors.length,
      appointments: data.appointments.length,
      billing: data.billing.length,
    });

    setTimeout(() => {
      setChatMessages((prev) => [...prev, { id: `b-${Date.now()}`, role: "bot", text: reply }]);
      setChatBusy(false);
    }, 450);
  };

  return (
    <>
      <style>{styles}</style>

      {modal && (
        <AuthModal
          defaultTab={modal}
          onClose={() => setModal(null)}
          onLogin={doLogin}
          onRegister={doRegister}
        />
      )}

      {!user ? (
        <LandingView onLoginClick={() => setModal("login")} onRegisterClick={() => setModal("register")} />
      ) : (
        <AppShell
          user={user}
          data={data}
          users={users}
          auditLogs={auditLogs}
          page={page}
          setPage={setPage}
          onLogout={doLogout}
          portalError={portalError}
          onReload={loadWorkspace}
          loading={loading}
          booking={booking}
          setBooking={setBooking}
          onCreate={createAppointment}
          onEditStart={startEditAppointment}
          onDeleteAppointment={deleteAppointment}
          editTarget={editTarget}
          onUpdate={updateAppointment}
          onCancelEdit={cancelEditAppointment}
          patientForm={patientForm}
          setPatientForm={setPatientForm}
          patientEditId={patientEditId}
          onCreatePatient={createPatient}
          onUpdatePatient={updatePatient}
          onEditPatient={editPatient}
          onDeletePatient={deletePatient}
          onCancelPatientEdit={cancelPatientEdit}
          doctorForm={doctorForm}
          setDoctorForm={setDoctorForm}
          doctorEditId={doctorEditId}
          onCreateDoctor={createDoctor}
          onUpdateDoctor={updateDoctor}
          onEditDoctor={editDoctor}
          onDeleteDoctor={deleteDoctor}
          onCancelDoctorEdit={cancelDoctorEdit}
          onUserRoleChange={updateUserRole}
          onUserDelete={deleteUser}
          bookMsg={bookMsg}
          notifications={notifications}
          unreadCount={unreadCount}
          onOpenNotifications={openNotifications}
          onMarkAllRead={markAllRead}
          chatMessages={chatMessages}
          chatInput={chatInput}
          setChatInput={setChatInput}
          onChatSend={sendChat}
          chatBusy={chatBusy}
        />
      )}
    </>
  );
}
