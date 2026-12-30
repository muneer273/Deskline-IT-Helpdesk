import React, { useEffect, useMemo, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Ticket as TicketIcon,
  Users,
  Wifi,
  X,
  AlertCircle,
  Monitor,
  Filter,
  RefreshCw,
} from "lucide-react";
import "./style.css";

type Role = "Admin" | "Agent" | "Requester";
type User = { id: string; name: string; email: string; role: Role };
type Agent = { id: string; name: string; role: Role };
type Ticket = {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  requesterId: string;
  requester: string;
  assigneeId: string | null;
  assignee: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
};
type Comment = {
  id: number;
  author: string;
  body: string;
  system: boolean;
  createdAt: string;
};
type Session = { token: string; user: User };
type View = "overview" | "tickets" | "mine" | "team";
const categories = ["Hardware", "Software", "Network", "Access", "Other"],
  priorities = ["Low", "Medium", "High", "Urgent"],
  statuses = ["Open", "In progress", "Waiting", "Resolved"];
const fmt = (d: string) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const time = (d: string) =>
  new Date(d).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const initials = (s: string) =>
  s
    .split(" ")
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
const ticketId = (id: number) => "HD-" + String(id).padStart(4, "0");
const cls = (s: string) => s.toLowerCase().replaceAll(" ", "-");
function readSession(): Session | null {
  try {
    return JSON.parse(sessionStorage.getItem("deskline-session") || "null");
  } catch {
    return null;
  }
}
let token = readSession()?.token;
async function api<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const r = await fetch("/api" + path, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...opts.headers,
    },
  });
  const data = await r
    .json()
    .catch(() => ({ error: "Unable to reach the server." }));
  if (!r.ok) {
    if (r.status === 401 && token) {
      sessionStorage.removeItem("deskline-session");
      token = undefined;
      window.dispatchEvent(new Event("session-expired"));
    }
    throw new Error(data.error || `Request failed (${r.status})`);
  }
  return data as T;
}
function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  return (
    <span className={"avatar " + (small ? "small" : "")}>{initials(name)}</span>
  );
}
function Badge({ value }: { value: string }) {
  return (
    <span className={"badge " + cls(value)}>
      <span />
      {value}
    </span>
  );
}
function Priority({ value }: { value: string }) {
  return (
    <span className={"priority " + cls(value)}>
      <span className="priority-bars">
        <i />
        <i />
        <i />
      </span>
      {value}
    </span>
  );
}
function Logo() {
  return (
    <div className="brand">
      <div className="logo">
        <Headphones size={23} strokeWidth={2.5} />
      </div>
      <span>
        deskline<span className="brand-dot">.</span>
        <small>IT SUPPORT</small>
      </span>
    </div>
  );
}
function Login({ onLogin }: { onLogin: (session: Session) => void }) {
  const [register, setRegister] = useState(false),
    [demo, setDemo] = useState(false),
    [email, setEmail] = useState(""),
    [name, setName] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    api<{ enabled: boolean }>("/auth/demo")
      .then((x) => setDemo(x.enabled))
      .catch(() => {});
  }, []);
  async function submit(event?: FormEvent, quick?: string) {
    event?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await api<Session>(
        "/auth/" + (register && !quick ? "register" : "login"),
        {
          method: "POST",
          body: JSON.stringify({
            name,
            email: quick ? quick + "@deskline.test" : email,
            password: quick ? "DesklineDemo123!" : password,
          }),
        },
      );
      onLogin(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-shell">
      <section className="login-side">
        <Logo />
        <div className="login-hero">
          <div className="hero-icon">
            <Headphones size={44} />
          </div>
          <h1>
            Better support.
            <br />
            Less friction.
          </h1>
          <p>
            A single place to manage IT requests, keep teams connected, and get
            back to work.
          </p>
          <div className="login-preview">
            <div>
              <div className="mini-icon">
                <CheckCircle2 size={20} />
              </div>
              <span>
                <b>Support that stays on track</b>
                <small>Organize, assign and resolve tickets.</small>
              </span>
            </div>
            <div>
              <div className="mini-icon">
                <ShieldCheck size={20} />
              </div>
              <span>
                <b>Clear ownership</b>
                <small>Role-based access for every team.</small>
              </span>
            </div>
          </div>
        </div>
        <div className="login-bottom">
          Deskline · IT helpdesk portfolio project
        </div>
      </section>
      <section className="login-main">
        <form className="login-form" onSubmit={submit}>
          <span className="eyebrow">WORKSPACE ACCESS</span>
          <h2>{register ? "Create an account" : "Welcome back"}</h2>
          <p>
            {register
              ? "Register to submit and track support requests."
              : "Sign in to your helpdesk workspace."}
          </p>
          {register && (
            <label>
              Full name
              <input
                value={name}
                required
                maxLength={80}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              minLength={register ? 12 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                register ? "At least 12 characters" : "Enter password"
              }
            />
          </label>
          {error && <div className="error">{error}</div>}
          <button className="primary login-submit" disabled={busy}>
            {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
            <ArrowRight size={17} />
          </button>
          <p className="switch-auth">
            {register ? "Already registered?" : "Need an account?"}{" "}
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
            >
              {register ? "Sign in" : "Create account"}
            </button>
          </p>
          {demo && (
            <div className="demo-login">
              <div className="demo-label">Try a demo account</div>
              <div className="demo-buttons">
                {(["admin", "agent", "user"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={busy}
                    onClick={() => submit(undefined, r)}
                  >
                    {r === "admin"
                      ? "Administrator"
                      : r === "agent"
                        ? "Support agent"
                        : "Requester"}
                    <ArrowUpRight size={14} />
                  </button>
                ))}
              </div>
              <small>Demo data only. No real personal information.</small>
            </div>
          )}
        </form>
      </section>
    </main>
  );
}
function NewTicketModal({
  close,
  created,
}: {
  close: () => void;
  created: (t: Ticket) => void;
}) {
  const [title, setTitle] = useState(""),
    [description, setDescription] = useState(""),
    [category, setCategory] = useState("Hardware"),
    [priority, setPriority] = useState("Medium"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      created(
        await api<Ticket>("/tickets", {
          method: "POST",
          body: JSON.stringify({ title, description, category, priority }),
        }),
      );
      close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <form className="modal" aria-label="New ticket" onSubmit={submit}>
        <div className="modal-head">
          <div>
            <h2>Create a ticket</h2>
            <p>Tell us what you need help with.</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close"
            onClick={close}
          >
            <X size={21} />
          </button>
        </div>
        <label>
          Subject
          <input
            autoFocus
            required
            minLength={5}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Cannot connect to Wi-Fi"
          />
        </label>
        <div className="form-grid">
          <label>
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {priorities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Description
          <textarea
            required
            minLength={10}
            maxLength={3000}
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the problem and anything you have tried…"
          />
        </label>
        {error && <div className="error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {busy ? "Creating…" : "Create ticket"}
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
    </div>
  );
}
function Detail({
  id,
  user,
  close,
  changed,
}: {
  id: number;
  user: User;
  close: () => void;
  changed: () => void;
}) {
  const [data, setData] = useState<{
      ticket: Ticket;
      comments: Comment[];
    } | null>(null),
    [agents, setAgents] = useState<Agent[]>([]),
    [status, setStatus] = useState(""),
    [priority, setPriority] = useState(""),
    [assignee, setAssignee] = useState(""),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const staff = user.role !== "Requester";
  async function load() {
    try {
      const d = await api<{ ticket: Ticket; comments: Comment[] }>(
        "/tickets/" + id,
      );
      setData(d);
      setStatus(d.ticket.status);
      setPriority(d.ticket.priority);
      setAssignee(d.ticket.assigneeId || "");
      if (staff) setAgents(await api<Agent[]>("/agents"));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    setData(null);
    load();
  }, [id]);
  async function save() {
    setBusy(true);
    setError("");
    try {
      await api("/tickets/" + id, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          priority,
          assigneeId: assignee || null,
        }),
      });
      await load();
      changed();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/tickets/" + id + "/comments", {
        method: "POST",
        body: JSON.stringify({ body: message }),
      });
      setMessage("");
      await load();
      changed();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const t = data?.ticket;
  return (
    <div
      className="overlay drawer-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <aside className="drawer" aria-label="Ticket details">
        <div className="drawer-top">
          <span>Ticket details</span>
          <button
            className="icon-btn"
            onClick={close}
            aria-label="Close details"
          >
            <X size={22} />
          </button>
        </div>
        {error && <div className="error">{error}</div>}
        {!t ? (
          <div className="loading">Loading ticket…</div>
        ) : (
          <>
            <div className="detail-title">
              <span className="ticket-key">{ticketId(t.id)}</span>
              <h2>{t.title}</h2>
              <div className="detail-badges">
                <Badge value={t.status} />
                <Priority value={t.priority} />
                <span>{t.category}</span>
              </div>
            </div>
            <div className="detail-meta">
              <div>
                <span>Requested by</span>
                <b>
                  <Avatar name={t.requester} small />
                  {t.requester}
                </b>
              </div>
              <div>
                <span>Created</span>
                <b>{time(t.createdAt)}</b>
              </div>
            </div>
            <section className="detail-section">
              <h3>Description</h3>
              <p>{t.description}</p>
            </section>
            {staff && (
              <section className="detail-section">
                <h3>Manage ticket</h3>
                <div className="form-grid">
                  <label>
                    Status
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                    >
                      {statuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Priority
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                    >
                      {priorities.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Assigned to
                  <select
                    value={assignee}
                    onChange={(e) => setAssignee(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {agents.map((a) => (
                      <option value={a.id} key={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="primary"
                  disabled={
                    busy ||
                    (status === t.status &&
                      priority === t.priority &&
                      assignee === (t.assigneeId || ""))
                  }
                  onClick={save}
                >
                  Save changes
                </button>
              </section>
            )}
            <section className="detail-section">
              <h3>Activity &amp; comments</h3>
              {data.comments.length === 0 && (
                <p className="muted">No activity yet.</p>
              )}
              {data.comments.map((c) => (
                <div
                  className={"comment " + (c.system ? "system-comment" : "")}
                  key={c.id}
                >
                  {c.system ? (
                    <Activity size={17} />
                  ) : (
                    <Avatar name={c.author} small />
                  )}
                  <div>
                    <b>{c.author}</b>
                    <small>{time(c.createdAt)}</small>
                    <p>{c.body}</p>
                  </div>
                </div>
              ))}
              <form onSubmit={send}>
                <label>
                  Add a comment
                  <textarea
                    rows={3}
                    required
                    maxLength={2000}
                    placeholder="Write a message…"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </label>
                <button className="primary" disabled={busy || !message.trim()}>
                  Send message <MessageSquare size={15} />
                </button>
              </form>
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
function Team() {
  const [users, setUsers] = useState<User[]>([]),
    [err, setErr] = useState("");
  useEffect(() => {
    api<User[]>("/users")
      .then(setUsers)
      .catch((e) => setErr(e.message));
  }, []);
  async function role(id: string, role: Role) {
    setErr("");
    try {
      const u = await api<User>("/users/" + id + "/role", {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      setUsers((x) => x.map((a) => (a.id === id ? u : a)));
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  return (
    <div className="panel team-panel">
      <div className="panel-heading">
        <div>
          <h2>Team members</h2>
          <p>Manage workspace access and support roles.</p>
        </div>
      </div>
      {err && <div className="error">{err}</div>}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="person">
                    <Avatar name={u.name} />
                    <b>{u.name}</b>
                  </div>
                </td>
                <td>{u.email}</td>
                <td>
                  <select
                    aria-label={"Role for " + u.name}
                    value={u.role}
                    onChange={(e) => role(u.id, e.target.value as Role)}
                  >
                    {["Admin", "Agent", "Requester"].map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
function Dashboard({
  session,
  onLogout,
}: {
  session: Session;
  onLogout: () => void;
}) {
  const user = session.user,
    staff = user.role !== "Requester";
  const [view, setView] = useState<View>("overview"),
    [tickets, setTickets] = useState<Ticket[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [newTicket, setNewTicket] = useState(false),
    [selected, setSelected] = useState<number | null>(null),
    [search, setSearch] = useState(""),
    [filterStatus, setFilterStatus] = useState("All statuses"),
    [filterPriority, setFilterPriority] = useState("All priorities"),
    [page, setPage] = useState(1),
    [mobile, setMobile] = useState(false),
    [notifications, setNotifications] = useState(false),
    [toast, setToast] = useState("");
  async function load() {
    try {
      setTickets(await api<Ticket[]>("/tickets"));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    setPage(1);
  }, [view, search, filterStatus, filterPriority]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(id);
  }, [toast]);
  function go(v: View) {
    setView(v);
    setSearch("");
    setFilterStatus("All statuses");
    setFilterPriority("All priorities");
    setMobile(false);
  }
  const counts = useMemo(
    () => ({
      total: tickets.length,
      open: tickets.filter((t) => t.status === "Open").length,
      working: tickets.filter((t) => t.status === "In progress").length,
      resolved: tickets.filter((t) => t.status === "Resolved").length,
    }),
    [tickets],
  );
  const filtered = tickets.filter(
    (t) =>
      (view !== "mine" ||
        (staff ? t.assigneeId === user.id : t.requesterId === user.id)) &&
      (!search ||
        [t.title, ticketId(t.id), t.requester, t.category]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase())) &&
      (filterStatus === "All statuses" || t.status === filterStatus) &&
      (filterPriority === "All priorities" || t.priority === filterPriority),
  );
  const pageSize = view === "overview" ? 6 : 10,
    pages = Math.max(1, Math.ceil(filtered.length / pageSize)),
    current = Math.min(page, pages),
    shown = filtered.slice((current - 1) * pageSize, current * pageSize);
  const stats = [
    {
      name: "Total tickets",
      value: counts.total,
      icon: TicketIcon,
      kind: "blue",
      note: "All requests",
      filter: "All statuses",
    },
    {
      name: "Open tickets",
      value: counts.open,
      icon: Inbox,
      kind: "orange",
      note: "Awaiting action",
      filter: "Open",
    },
    {
      name: "In progress",
      value: counts.working,
      icon: Clock,
      kind: "purple",
      note: "Being investigated",
      filter: "In progress",
    },
    {
      name: "Resolved",
      value: counts.resolved,
      icon: CheckCircle2,
      kind: "green",
      note: "Completed requests",
      filter: "Resolved",
    },
  ];
  const navItems = [
    { id: "overview", name: "Overview", icon: LayoutDashboard },
    { id: "tickets", name: "All tickets", icon: TicketIcon },
    {
      id: "mine",
      name: staff ? "My assigned tickets" : "My requests",
      icon: Inbox,
    },
    ...(user.role === "Admin"
      ? [{ id: "team", name: "Team & access", icon: Users }]
      : []),
  ];
  return (
    <div className="app-layout">
      <aside className={"sidebar " + (mobile ? "mobile-open" : "")}>
        <Logo />
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {navItems.map((n) => (
            <button
              key={n.id}
              className={"nav-item " + (view === n.id ? "active" : "")}
              onClick={() => go(n.id as View)}
            >
              <n.icon size={19} />
              <span>{n.name}</span>
              {n.id === "tickets" && (
                <span className="nav-count">{counts.open}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="support-card">
            <div className="support-icon">
              <Headphones size={17} />
            </div>
            <b>Need IT support?</b>
            <p>Create a request and we'll track it here.</p>
            <button
              onClick={() => {
                setNewTicket(true);
                setMobile(false);
              }}
            >
              <Plus size={15} /> New request
            </button>
          </div>
          <div className="sidebar-user">
            <Avatar name={user.name} />
            <div>
              <b>{user.name}</b>
              <small>{user.role}</small>
            </div>
            <button aria-label="Sign out" title="Sign out" onClick={onLogout}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-btn mobile-menu"
              onClick={() => setMobile(!mobile)}
              aria-label="Menu"
            >
              <Menu size={22} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={15} />
            <b>{navItems.find((n) => n.id === view)?.name}</b>
          </div>
          <div className="header-actions">
            <button
              className="icon-btn notification-btn"
              onClick={() => setNotifications(!notifications)}
              aria-label="Recent updates"
            >
              <Bell size={20} />
              {tickets.length > 0 && <i />}
            </button>
            <span className="header-divider" />
            <Avatar name={user.name} />
          </div>
          {notifications && (
            <div className="notification-pop">
              <div className="pop-title">
                <b>Recent updates</b>
                <button
                  className="icon-btn"
                  onClick={() => setNotifications(false)}
                  aria-label="Close updates"
                >
                  <X size={16} />
                </button>
              </div>
              {[...tickets]
                .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                .slice(0, 5)
                .map((t) => (
                  <button
                    className="update-row"
                    key={t.id}
                    onClick={() => {
                      setSelected(t.id);
                      setNotifications(false);
                    }}
                  >
                    <Activity size={17} />
                    <span>
                      <b>{t.title}</b>
                      <small>
                        {ticketId(t.id)} · {t.status} · {time(t.updatedAt)}
                      </small>
                    </span>
                    <ChevronRight size={15} />
                  </button>
                ))}
              {!tickets.length && <p className="muted">No updates yet.</p>}
            </div>
          )}
        </header>
        <main className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                {view === "overview"
                  ? "SUPPORT WORKSPACE"
                  : view === "team"
                    ? "ADMINISTRATION"
                    : "TICKET MANAGEMENT"}
              </div>
              <h1>
                {view === "overview"
                  ? "Good " +
                    (new Date().getHours() < 12
                      ? "morning"
                      : new Date().getHours() < 18
                        ? "afternoon"
                        : "evening") +
                    ", " +
                    user.name.split(" ")[0]
                  : view === "team"
                    ? "Team & access"
                    : view === "mine"
                      ? "My tickets"
                      : "All tickets"}
              </h1>
              <p>
                {view === "overview"
                  ? "Here’s what’s happening with your IT support requests today."
                  : view === "team"
                    ? "Manage users and their access to the helpdesk."
                    : "Search, track and manage support requests."}
              </p>
            </div>
            <button
              className="primary create-button"
              onClick={() => setNewTicket(true)}
            >
              <Plus size={19} /> New ticket
            </button>
          </div>
          {error && (
            <div className="error">
              {error}{" "}
              <button className="text-button" onClick={load}>
                Retry
              </button>
            </div>
          )}
          {view === "team" ? (
            <Team />
          ) : (
            <>
              {view === "overview" && (
                <>
                  <div className="stats-grid">
                    {stats.map((s) => (
                      <button
                        className="stat"
                        key={s.name}
                        onClick={() => {
                          go("tickets");
                          setFilterStatus(s.filter);
                        }}
                      >
                        <div className="stat-top">
                          <span>{s.name}</span>
                          <div className={"stat-icon " + s.kind}>
                            <s.icon size={19} />
                          </div>
                        </div>
                        <strong>{s.value}</strong>
                        <div className="stat-note">
                          {s.note}
                          <ArrowUpRight size={15} />
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="insights">
                    <section className="panel workload">
                      <div className="panel-heading">
                        <div>
                          <h2>Ticket overview</h2>
                          <p>Current workload by status</p>
                        </div>
                        <Activity size={19} />
                      </div>
                      <div className="stacked-bar">
                        {statuses.map((s) => {
                          const n = tickets.filter(
                            (t) => t.status === s,
                          ).length;
                          return (
                            <div
                              key={s}
                              className={"bar-segment " + cls(s)}
                              style={{
                                width:
                                  (counts.total
                                    ? (n / counts.total) * 100
                                    : 0) + "%",
                              }}
                              title={s + ": " + n}
                            />
                          );
                        })}
                      </div>
                      <div className="legend">
                        {statuses.map((s) => (
                          <button
                            key={s}
                            onClick={() => {
                              go("tickets");
                              setFilterStatus(s);
                            }}
                          >
                            <span className={"legend-dot " + cls(s)} />
                            <span>{s}</span>
                            <b>
                              {tickets.filter((t) => t.status === s).length}
                            </b>
                          </button>
                        ))}
                      </div>
                    </section>
                    <section className="panel categories">
                      <div className="panel-heading">
                        <div>
                          <h2>Requests by category</h2>
                          <p>Most reported issues</p>
                        </div>
                        <Filter size={19} />
                      </div>
                      {categories
                        .slice()
                        .sort(
                          (a, b) =>
                            tickets.filter((t) => t.category === b).length -
                            tickets.filter((t) => t.category === a).length,
                        )
                        .slice(0, 3)
                        .map((c) => {
                          const count = tickets.filter(
                            (t) => t.category === c,
                          ).length;
                          return (
                            <div className="category-line" key={c}>
                              <span>{c}</span>
                              <div>
                                <i
                                  style={{
                                    width:
                                      (counts.total
                                        ? (count / counts.total) * 100
                                        : 0) + "%",
                                  }}
                                />
                              </div>
                              <b>{count}</b>
                            </div>
                          );
                        })}
                    </section>
                  </div>
                </>
              )}
              <section className="panel tickets-panel">
                <div className="panel-heading ticket-heading">
                  <div>
                    <h2>
                      {view === "overview"
                        ? "Recent tickets"
                        : view === "mine"
                          ? "My tickets"
                          : "All tickets"}{" "}
                      <span className="count-badge">{filtered.length}</span>
                    </h2>
                    <p>
                      {view === "overview"
                        ? "Keep track of the latest support requests."
                        : "Select a ticket to see details and activity."}
                    </p>
                  </div>
                  {view === "overview" && (
                    <button
                      className="text-button view-all"
                      onClick={() => go("tickets")}
                    >
                      View all tickets <ArrowRight size={15} />
                    </button>
                  )}
                </div>
                <div className="toolbar">
                  <div className="search-box">
                    <Search size={18} />
                    <input
                      aria-label="Search tickets"
                      placeholder="Search tickets..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    {search && (
                      <button
                        className="icon-btn"
                        aria-label="Clear search"
                        onClick={() => setSearch("")}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                  <div className="filters">
                    <SlidersHorizontal size={17} />
                    <select
                      aria-label="Filter status"
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      {["All statuses", ...statuses].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter priority"
                      value={filterPriority}
                      onChange={(e) => setFilterPriority(e.target.value)}
                    >
                      {["All priorities", ...priorities].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <button
                      className="icon-btn refresh"
                      aria-label="Refresh tickets"
                      onClick={load}
                    >
                      <RefreshCw size={17} />
                    </button>
                  </div>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>
                          Ticket <ArrowDown size={13} />
                        </th>
                        <th>Status</th>
                        <th>Priority</th>
                        <th>Assigned to</th>
                        <th>Created</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((t) => (
                        <tr
                          key={t.id}
                          tabIndex={0}
                          onClick={() => setSelected(t.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") setSelected(t.id);
                          }}
                        >
                          <td className="subject">
                            <span className="ticket-id">
                              {ticketId(t.id)} · {t.category}
                            </span>
                            <b>{t.title}</b>
                          </td>
                          <td>
                            <Badge value={t.status} />
                          </td>
                          <td>
                            <Priority value={t.priority} />
                          </td>
                          <td>
                            {t.assignee ? (
                              <div className="person">
                                <Avatar name={t.assignee} small />
                                <span>{t.assignee}</span>
                              </div>
                            ) : (
                              <span className="muted">Unassigned</span>
                            )}
                          </td>
                          <td>{fmt(t.createdAt)}</td>
                          <td>
                            <ChevronRight size={17} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!shown.length && (
                    <div className="empty">
                      <Inbox size={32} />
                      <h3>
                        {loading ? "Loading tickets…" : "No tickets found"}
                      </h3>
                      <p>
                        {loading
                          ? "Connecting to your workspace."
                          : "Try changing the filters or create a new request."}
                      </p>
                    </div>
                  )}
                </div>
                <div className="table-footer">
                  <span>
                    {filtered.length
                      ? (current - 1) * pageSize +
                        1 +
                        "–" +
                        Math.min(current * pageSize, filtered.length)
                      : 0}{" "}
                    of {filtered.length} tickets
                  </span>
                  <div>
                    <button
                      className="secondary"
                      onClick={() => setPage(current - 1)}
                      disabled={current === 1}
                    >
                      <ChevronLeft size={16} /> Previous
                    </button>
                    <button
                      className="secondary"
                      onClick={() => setPage(current + 1)}
                      disabled={current === pages}
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}
        </main>
        <footer className="app-footer">
          Deskline · IT support workspace <span>Portfolio edition</span>
        </footer>
      </div>
      {newTicket && (
        <NewTicketModal
          close={() => setNewTicket(false)}
          created={(t) => {
            load();
            setToast(ticketId(t.id) + " created successfully");
            setSelected(t.id);
          }}
        />
      )}
      {selected !== null && (
        <Detail
          id={selected}
          user={user}
          close={() => setSelected(null)}
          changed={load}
        />
      )}{" "}
      {toast && (
        <div className="toast">
          <CheckCircle2 size={20} />
          {toast}
          <button
            className="icon-btn"
            onClick={() => setToast("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
function App() {
  const [session, setSession] = useState<Session | null>(readSession);
  useEffect(() => {
    const f = () => setSession(null);
    window.addEventListener("session-expired", f);
    return () => window.removeEventListener("session-expired", f);
  }, []);
  return session ? (
    <Dashboard
      session={session}
      onLogout={() => {
        token = undefined;
        sessionStorage.removeItem("deskline-session");
        setSession(null);
      }}
    />
  ) : (
    <Login
      onLogin={(s) => {
        token = s.token;
        sessionStorage.setItem("deskline-session", JSON.stringify(s));
        setSession(s);
      }}
    />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
