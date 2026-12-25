import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, useApi } from "../lib/api";
import { ErrorPanel } from "../components/PortalUI";
import SignedOutDashboard from "../components/SignedOutDashboard";
import Icon from "../components/DriveIcon";

const control =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#d8cbb8] px-4 py-2 text-sm transition-colors hover:bg-[#eee5d7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b08a4e] disabled:opacity-50";

export default function StudioAudit() {
  const me = useApi("/me");
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(false);
  const [error, setError] = useState(null);

  const [userSearch, setUserSearch] = useState("");
  const [logSearch, setLogSearch] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState("desc");
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState("");

  useEffect(() => {
    document.title = selectedUser
      ? `Audit: ${selectedUser} | Hoe Studio`
      : "Forensic Audit Log | Hoe Studio";
  }, [selectedUser]);

  async function loadUsers() {
    setLoading(true);
    setError(null);
    try {
      const data = await api("/studio/audit/users");
      setUsers(data);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  async function loadUserLogs(actorEmail, sort = sortBy, order = sortOrder) {
    setLogsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        email: actorEmail,
        sort,
        order,
      });
      const data = await api(`/studio/audit?${params.toString()}`);
      setLogs(data);
    } catch (e) {
      setError(e);
    } finally {
      setLogsLoading(false);
    }
  }

  useEffect(() => {
    if (me.data?.administrator) loadUsers();
    else if (me.data || me.error) setLoading(false);
  }, [me.data, me.error]);

  useEffect(() => {
    if (selectedUser && me.data?.administrator) {
      loadUserLogs(selectedUser, sortBy, sortOrder);
    }
  }, [selectedUser, sortBy, sortOrder]);

  const shell =
    "mx-auto min-h-[75vh] max-w-[1360px] px-4 pb-16 pt-28 font-body text-[#241c16] sm:px-8 sm:pt-32 lg:px-12";

  if (me.loading || loading) {
    return (
      <main className={shell} aria-busy="true">
        <div className="mb-6 h-16 max-w-md rounded-lg bg-[#e9e0d4] motion-safe:animate-pulse" />
        <div className="h-64 rounded-lg bg-[#ede5d9] motion-safe:animate-pulse" />
      </main>
    );
  }

  if (me.error?.status === 401) return <SignedOutDashboard studio />;
  if (me.error)
    return (
      <main className={shell}>
        <ErrorPanel error={me.error} retry={me.reload} />
      </main>
    );

  if (!me.data?.administrator) {
    return (
      <main className={shell}>
        <h1 className="font-display text-3xl">
          Studio administrator access required
        </h1>
        <p className="mt-2 text-sm text-[#80705d]">
          Only studio administrators can view or export forensic activity logs.
        </p>
        <Link className={`${control} mt-6`} to="/dashboard">
          Back to dashboard
        </Link>
      </main>
    );
  }

  if (error)
    return (
      <main className={shell}>
        <ErrorPanel
          error={error}
          retry={() =>
            selectedUser ? loadUserLogs(selectedUser) : loadUsers()
          }
        />
      </main>
    );

  async function handleExport(targetEmail = null) {
    setExporting(true);
    setExportStatus("");
    try {
      const urlPath = targetEmail
        ? `/studio/audit/export?email=${encodeURIComponent(targetEmail)}`
        : "/studio/audit/export";
      const bundle = await api(urlPath);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hoe-studio-evidence-${targetEmail ? targetEmail.replace(/[^a-z0-9]/gi, "_") : "all"}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setExportStatus(
        `Evidence package exported (${bundle.chain_integrity?.exported_records} records). Chain integrity: ${bundle.chain_integrity?.verified ? "VERIFIED" : "BROKEN"} • SHA-256: ${bundle.evidence_sha256}`,
      );
      if (selectedUser) await loadUserLogs(selectedUser);
      else await loadUsers();
    } catch (e) {
      setExportStatus(`Export failed: ${e.message}`);
    } finally {
      setExporting(false);
    }
  }

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder(field === "date" ? "desc" : "asc");
    }
  };

  const visibleUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return [u.actor, u.actor_role, u.last_ip, u.last_location]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const visibleLogs = logs.filter((r) => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return true;
    return [r.action, r.subject, r.ip_address, r.location, r.file_sha256, r.project_id]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  return (
    <main className={shell}>
      <header className="flex flex-col justify-between gap-6 border-b border-[#ded4c5] pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#9a8a74]">
            Restricted • Administrator Only
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl">
            {selectedUser
              ? `Activity Trail: ${selectedUser}`
              : "Forensic Activity & User Audit"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#80705d]">
            {selectedUser
              ? "Sorted forensic chain-of-custody records with timestamps, locations, IP addresses, and file SHA-256 checksums."
              : "Select a user account to inspect their chronological activity, IP history, location data, and file checksums."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedUser && (
            <button
              className={control}
              onClick={() => {
                setSelectedUser(null);
                setLogSearch("");
                loadUsers();
              }}
            >
              ← All users
            </button>
          )}
          <button
            className={`${control} border-[#241c16] bg-[#241c16] text-[#fbf8f2] hover:bg-[#46372a]`}
            disabled={exporting}
            onClick={() => handleExport(selectedUser)}
          >
            <Icon name="lock" size={16} />
            {exporting
              ? "Generating package…"
              : selectedUser
                ? "Export User Sec. 84 JSON"
                : "Export Full Sec. 84 JSON"}
          </button>
          <Link className={control} to="/studio">
            Studio workspace
          </Link>
        </div>
      </header>

      {exportStatus && (
        <p
          className="mt-5 break-all rounded-md border border-[#c7d3bc] bg-[#eef3e8] p-4 font-mono text-xs text-[#3b4d2b]"
          role="status"
        >
          {exportStatus}
        </p>
      )}

      {!selectedUser ? (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <label className="flex min-h-10 w-full items-center gap-2 border-b border-[#cdbfa9] focus-within:border-[#b08a4e] sm:w-80">
              <Icon name="search" size={16} />
              <input
                aria-label="Search users"
                placeholder="Search user email, IP, or location…"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full bg-transparent py-2 text-sm outline-none"
              />
            </label>
            <span className="text-xs text-[#80705d]">
              {visibleUsers.length} tracked {visibleUsers.length === 1 ? "user" : "users"}
            </span>
          </div>

          <div className="mt-6 overflow-x-auto rounded-lg border border-[#e0d6c8] bg-[#fffdf9]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#e0d6c8] bg-[#f7f2ea] text-[#80705d]">
                  <th className="px-4 py-3 font-medium">User Email & Role</th>
                  <th className="px-4 py-3 font-medium">Last Date & Time (UTC)</th>
                  <th className="px-4 py-3 font-medium">Last Location</th>
                  <th className="px-4 py-3 font-medium">Last IP Address</th>
                  <th className="px-4 py-3 font-medium">Events</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eee5d7]">
                {visibleUsers.map((u) => (
                  <tr
                    key={u.actor}
                    onClick={() => setSelectedUser(u.actor)}
                    className="cursor-pointer transition-colors hover:bg-[#f4ede1]"
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#241c16]">{u.actor}</div>
                      <div className="text-[11px] text-[#9a8a74]">{u.actor_role}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono">
                      {new Date(u.last_seen).toISOString().replace("T", " ").slice(0, 19)}Z
                    </td>
                    <td className="px-4 py-3.5 text-[#5d4f42]">{u.last_location}</td>
                    <td className="px-4 py-3.5 font-mono">{u.last_ip}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-medium">{u.event_count}</span>
                      {u.failed_count > 0 && (
                        <span className="ml-2 rounded bg-[#f4e6df] px-1.5 py-0.5 text-[10px] text-[#934c39]">
                          {u.failed_count} failed
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right text-[#7f5c30] underline">
                      View trail →
                    </td>
                  </tr>
                ))}
                {!visibleUsers.length && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#80705d]">
                      No users match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <label className="flex min-h-10 w-full items-center gap-2 border-b border-[#cdbfa9] focus-within:border-[#b08a4e] sm:w-80">
              <Icon name="search" size={16} />
              <input
                aria-label="Filter user events"
                placeholder="Filter action, IP, location, SHA-256…"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                className="w-full bg-transparent py-2 text-sm outline-none"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#80705d]">Sort by:</span>
              {[
                ["date", "Date & Time"],
                ["location", "Location"],
                ["ip", "IP Address"],
              ].map(([field, label]) => (
                <button
                  key={field}
                  onClick={() => toggleSort(field)}
                  className={`min-h-9 rounded-md border px-3 text-xs transition-colors ${
                    sortBy === field
                      ? "border-[#241c16] bg-[#241c16] text-[#fbf8f2]"
                      : "border-[#d8cbb8] hover:bg-[#eee5d7]"
                  }`}
                >
                  {label} {sortBy === field ? (sortOrder === "asc" ? "↑" : "↓") : ""}
                </button>
              ))}
            </div>
          </div>

          {logsLoading ? (
            <div className="mt-6 h-48 rounded-lg bg-[#ede5d9] motion-safe:animate-pulse" />
          ) : (
            <div className="mt-6 overflow-x-auto rounded-lg border border-[#e0d6c8] bg-[#fffdf9]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e0d6c8] bg-[#f7f2ea] text-[#80705d]">
                    <th className="px-3 py-3 font-medium">ID</th>
                    <th
                      onClick={() => toggleSort("date")}
                      className="cursor-pointer px-3 py-3 font-medium hover:text-[#241c16]"
                    >
                      Date & Time (UTC) {sortBy === "date" ? (sortOrder === "asc" ? "↑" : "↓") : ""}
                    </th>
                    <th
                      onClick={() => toggleSort("location")}
                      className="cursor-pointer px-3 py-3 font-medium hover:text-[#241c16]"
                    >
                      Location {sortBy === "location" ? (sortOrder === "asc" ? "↑" : "↓") : ""}
                    </th>
                    <th
                      onClick={() => toggleSort("ip")}
                      className="cursor-pointer px-3 py-3 font-medium hover:text-[#241c16]"
                    >
                      IP Address & Session {sortBy === "ip" ? (sortOrder === "asc" ? "↑" : "↓") : ""}
                    </th>
                    <th className="px-3 py-3 font-medium">Action</th>
                    <th className="px-3 py-3 font-medium">Subject / File SHA-256</th>
                    <th className="px-3 py-3 font-medium">Entry Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee5d7]">
                  {visibleLogs.map((row) => (
                    <tr key={row.id} className="align-top hover:bg-[#faf6ef]">
                      <td className="px-3 py-3 font-mono text-[#9a8a74]">#{row.id}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono">
                        {new Date(row.created_at).toISOString().replace("T", " ").slice(0, 19)}Z
                      </td>
                      <td className="px-3 py-3 text-[#5d4f42]">{row.location}</td>
                      <td className="px-3 py-3 font-mono text-[11px]">
                        <div>{row.ip_address || "—"}</div>
                        {row.session_id && (
                          <div className="text-[#9a8a74]">sess:{row.session_id}</div>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <span className="font-mono font-medium">{row.action}</span>
                        {row.outcome !== "success" && (
                          <span className="ml-2 rounded bg-[#f4e6df] px-1.5 py-0.5 text-[10px] text-[#934c39]">
                            {row.outcome}
                          </span>
                        )}
                      </td>
                      <td className="max-w-xs px-3 py-3">
                        {row.subject && <div className="truncate font-medium">{row.subject}</div>}
                        {row.file_sha256 && (
                          <div
                            className="mt-0.5 truncate font-mono text-[10px] text-[#80705d]"
                            title={row.file_sha256}
                          >
                            SHA256: {row.file_sha256.slice(0, 20)}…
                          </div>
                        )}
                        {row.project_id && (
                          <Link
                            to={`/projects/${row.project_id}`}
                            className="mt-0.5 inline-block text-[11px] text-[#7f5c30] underline"
                          >
                            Project {row.project_id.slice(0, 8)}
                          </Link>
                        )}
                      </td>
                      <td
                        className="px-3 py-3 font-mono text-[10px] text-[#9a8a74]"
                        title={row.entry_hash}
                      >
                        {row.entry_hash?.slice(0, 14)}…
                      </td>
                    </tr>
                  ))}
                  {!visibleLogs.length && (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#80705d]">
                        No activity records match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </main>
  );
}