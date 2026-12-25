import { AccessBadge } from "../components/ProjectSharing";
import "./Project.css";
import Icon from "../components/DriveIcon";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, useApi, money } from "../lib/api";
import { ErrorPanel } from "../components/PortalUI";
import SignedOutDashboard from "../components/SignedOutDashboard";
export { default as ProjectForm } from "../components/ProjectForm";

const control =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#d8cbb8] px-4 py-2 text-sm transition-colors hover:bg-[#eee5d7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b08a4e] disabled:opacity-50";

const roles = {
  administrator: "Studio administrator",
  manager: "Project manager",
  editor: "Editor",
  owner: "Project owner",
  recipient: "Recipient",
};

export default function Dashboard({ studio = false }) {
  const me = useApi("/me"),
    projects = useApi("/projects"),
    navigate = useNavigate();
  const [message, setMessage] = useState(""),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState("all"),
    [sort, setSort] = useState("newest"),
    [view, setView] = useState("list"),
    [signingOut, setSigningOut] = useState(false);

  const signedOut = me.error?.status === 401 || projects.error?.status === 401;

  useEffect(() => {
    document.title = signedOut
      ? `${studio ? "Studio sign-in" : "Sign in to your projects"} | Hoe Studio`
      : `${studio ? "Studio workspace" : "Your projects"} | Hoe Studio`;
  }, [studio, signedOut]);

  const shell =
    "mx-auto min-h-[75vh] max-w-[1360px] px-4 pb-16 pt-28 font-body text-[#241c16] sm:px-8 sm:pt-32 lg:px-12";

  if (me.loading || projects.loading)
    return (
      <main className={shell} aria-busy="true" aria-label="Loading projects">
        <div className="mb-8 h-20 max-w-md rounded-lg bg-[#e9e0d4] motion-safe:animate-pulse" />
        <div className="mb-4 h-11 rounded-md bg-[#e9e0d4] motion-safe:animate-pulse" />
        <div className="grid gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-20 rounded-md bg-[#ede5d9] motion-safe:animate-pulse"
            />
          ))}
        </div>
      </main>
    );

  if (signedOut) return <SignedOutDashboard studio={studio} />;

  if (me.error || projects.error)
    return (
      <main className={shell}>
        <ErrorPanel
          error={me.error || projects.error}
          retry={() => {
            me.reload();
            projects.reload();
          }}
        />
      </main>
    );

  if (studio && !me.data.studio)
    return (
      <main className={shell}>
        <h1 className="font-display text-3xl">Studio access required</h1>
        <Link className={`${control} mt-6`} to="/dashboard">
          Your projects
        </Link>
      </main>
    );

  const all = projects.data,
    canCreate = studio && me.data.administrator;

  const matches = (p) =>
    filter === "all" ||
    (filter === "pending"
      ? p.access?.approval === "pending"
      : filter === "ready"
        ? p.status === "ready"
        : p.status !== "ready");

  const counts = {
    all: all.length,
    progress: all.filter((p) => p.status !== "ready").length,
    ready: all.filter((p) => p.status === "ready").length,
    pending: all.filter((p) => p.access?.approval === "pending").length,
  };

  const tabs = [
    ["all", "All"],
    ["progress", "In progress"],
    ["ready", "Ready"],
    ["pending", "Awaiting approval"],
  ];

  const visible = all
    .filter(
      (p) =>
        matches(p) &&
        `${p.title} ${p.category}`
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.title.localeCompare(b.title)
        : new Date(b.created_at || 0) - new Date(a.created_at || 0),
    );

  const fmtDate = (d) =>
    d
      ? new Date(d).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "";

  const Status = ({ p }) => (
    <span
      className={`inline-flex items-center gap-2 text-xs ${p.status === "ready" ? "text-[#586d43]" : "text-[#94703c]"}`}
    >
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${p.status === "ready" ? "bg-[#6f8a55]" : "bg-[#b08a4e]"}`}
      />
      {p.status === "ready" ? "Ready" : "In progress"}
    </span>
  );

  const rowFocus =
    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#b08a4e]";

  return (
    <main className={shell}>
      <header className="flex flex-col justify-between gap-6 border-b border-[#ded4c5] pb-6 lg:flex-row lg:items-end">
        <div className="min-w-0">
          <h1 className="font-display text-2xl leading-tight sm:text-3xl">
            {studio ? "Projects & deliveries" : "Your projects"}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#80705d]">
            {studio
              ? "Organize your work, manage access and deliver each collection."
              : "Your photographs, films and project details, all in one place."}
          </p>
          <p className="mt-1 break-all text-xs text-[#9a8a74]">
            Signed in as {me.data.email}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <button
              className={`${control} border-[#241c16] bg-[#241c16] text-[#fbf8f2] hover:bg-[#46372a]`}
              onClick={() => navigate("/studio/projects/new")}
            >
              <Icon name="plus" size={18} />
              New project
            </button>
          )}
          {canCreate && (
            <Link className={control} to="/studio/audit">
              <Icon name="lock" size={16} />
              Audit log
            </Link>
          )}
          {canCreate && (
            <Link className={control} to="/studio/settings">
              Studio settings
            </Link>
          )}
          {me.data.studio && (
            <Link className={control} to={studio ? "/dashboard" : "/studio"}>
              {studio ? "Customer view" : "Studio workspace"}
            </Link>
          )}
          <button
            className={`${control} border-transparent text-[#7f5c30] underline underline-offset-4 hover:bg-transparent hover:text-[#241c16]`}
            disabled={signingOut}
            onClick={async () => {
              setSigningOut(true);
              try {
                await api("/auth/logout", { method: "POST" });
                navigate("/login");
              } catch (e) {
                setMessage(e.message);
              } finally {
                setSigningOut(false);
              }
            }}
          >
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </header>

      {message && (
        <p
          className="mt-5 rounded-md border border-[#d6aca0] bg-[#f4e6df] p-4 text-sm text-[#934c39]"
          role="alert"
        >
          {message}
        </p>
      )}

      <section aria-label="Project collection" className="mt-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-[#e0d6c8]">
          <div className="-mb-px flex flex-wrap gap-x-5" role="group" aria-label="Filter projects">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={`flex min-h-11 items-center gap-2 border-b-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b08a4e] ${filter === key ? "border-[#241c16] font-medium text-[#241c16]" : "border-transparent text-[#80705d] hover:text-[#241c16]"}`}
              >
                {label}
                <span className="text-xs text-[#9a8a74]">{counts[key]}</span>
              </button>
            ))}
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-3 pb-2">
            <label className="flex min-h-10 w-full items-center gap-2 border-b border-[#cdbfa9] focus-within:border-[#b08a4e] sm:w-64">
              <Icon name="search" size={16} />
              <input
                aria-label="Search projects"
                placeholder="Search projects"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full min-w-0 bg-transparent py-2 text-sm outline-none"
              />
              {search && (
                <button
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="p-1"
                >
                  <Icon name="close" size={14} />
                </button>
              )}
            </label>
            <select
              aria-label="Sort projects"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="min-h-10 rounded-md border border-[#d8cbb8] bg-transparent px-3 text-xs"
            >
              <option value="newest">Newest first</option>
              <option value="name">Name, A to Z</option>
            </select>
            <div className="flex rounded-md border border-[#d8cbb8] p-0.5">
              {["list", "grid"].map((v) => (
                <button
                  key={v}
                  aria-label={`${v} view`}
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={`rounded p-2 ${view === v ? "bg-[#e9ddc7]" : "hover:bg-[#f1e8da]"}`}
                >
                  <Icon name={v} size={16} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <p role="status" className="sr-only">
          {visible.length} {visible.length === 1 ? "project" : "projects"} shown
        </p>

        {!visible.length ? (
          <div className="flex flex-col items-center px-4 py-20 text-center">
            <h2 className="font-display text-2xl">
              {all.length ? "No matching projects" : "No projects yet"}
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-[#8a765e]">
              {all.length
                ? "Try another search or choose a different filter."
                : canCreate
                  ? "Create a project to start organizing your next delivery."
                  : "Your projects will appear here when the studio invites you."}
            </p>
            {all.length > 0 ? (
              <button
                className={`${control} mt-6`}
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                Clear search and filters
              </button>
            ) : (
              canCreate && (
                <button
                  className={`${control} mt-6`}
                  onClick={() => navigate("/studio/projects/new")}
                >
                  Create project
                </button>
              )
            )}
          </div>
        ) : view === "list" ? (
          <div>
            <div
              aria-hidden="true"
              className="hidden grid-cols-[minmax(0,1fr)_9rem_8rem_8rem_1.5rem] gap-x-4 px-4 py-3 text-xs text-[#9a8a74] md:grid"
            >
              <span>Project</span>
              <span>Your role</span>
              <span>Created</span>
              <span>Access</span>
              <span />
            </div>
            <ul className="border-t border-[#e0d6c8]">
              {visible.map((p) => (
                <li key={p.id} className="border-b border-[#e9dfd1]">
                  <Link
                    to={`/projects/${p.id}`}
                    className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-4 transition-colors hover:bg-[#f4ede1] md:grid-cols-[minmax(0,1fr)_9rem_8rem_8rem_1.5rem] ${rowFocus}`}
                  >
                    <div className="min-w-0">
                      <h2 className="break-words font-display text-xl leading-snug">
                        {p.title}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#88745d]">
                        <span>{p.category}</span>
                        <Status p={p} />
                      </div>
                    </div>
                    <span className="hidden text-sm text-[#66594e] md:block">
                      {roles[p.access?.role] || "Project member"}
                    </span>
                    <span className="hidden text-sm text-[#66594e] md:block">
                      {fmtDate(p.created_at)}
                    </span>
                    <div className="flex flex-col items-end gap-1 md:items-start">
                      <AccessBadge status={p.access?.approval} />
                      {p.access?.permissions?.price && (
                        <strong className="text-sm font-medium">
                          {money(p.price, p.currency)}
                        </strong>
                      )}
                    </div>
                    <span className="hidden justify-self-end text-[#9a7a49] md:block">
                      <Icon name="chevron" size={16} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((p) => (
              <li key={p.id} className="min-w-0">
                <Link
                  to={`/projects/${p.id}`}
                  className="flex h-full flex-col justify-between gap-6 rounded-lg border border-[#e0d6c8] bg-[#fffdf9] p-5 transition-colors hover:border-[#b69a70] focus-visible:outline-2 focus-visible:outline-[#b08a4e]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs text-[#88745d]">
                      <span>{p.category}</span>
                      <Status p={p} />
                    </div>
                    <h2 className="mt-3 break-words font-display text-2xl leading-snug">
                      {p.title}
                    </h2>
                    <p className="mt-2 text-xs text-[#88745d]">
                      {roles[p.access?.role] || "Project member"}
                      {p.created_at ? `, created ${fmtDate(p.created_at)}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e9dfd1] pt-4">
                    <AccessBadge status={p.access?.approval} />
                    {p.access?.permissions?.price ? (
                      <strong className="text-sm font-medium">
                        {money(p.price, p.currency)}
                      </strong>
                    ) : (
                      <span className="text-[#9a7a49]">
                        <Icon name="chevron" size={16} />
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-6 flex items-start gap-2 text-xs leading-6 text-[#96816a]">
        <Icon name="lock" size={14} />
        <span>
          Project files require approved access. Public portfolio permission is
          managed separately inside each project.
        </span>
      </p>
    </main>
  );
}