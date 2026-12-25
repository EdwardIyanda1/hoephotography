import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, useApi, money } from "../lib/api";
import { ErrorPanel } from "../components/PortalUI";
import Icon from "../components/DriveIcon";

const shell =
  "mx-auto min-h-[75vh] max-w-[1100px] px-4 pb-24 pt-28 font-body text-[#241c16] sm:px-8 sm:pt-32";
const control =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#d8cbb8] px-4 py-2 text-sm transition-colors hover:bg-[#eee5d7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b08a4e] disabled:cursor-not-allowed disabled:opacity-50";
const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#241c16] bg-[#241c16] px-4 py-2 text-sm text-[#fbf8f2] transition-colors hover:bg-[#46372a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b08a4e] disabled:cursor-not-allowed disabled:opacity-50";
const inputClass =
  "min-h-11 w-full border-0 border-b border-[#cdbfa9] bg-transparent px-0 py-2 text-base text-[#241c16] transition-colors placeholder:text-[#b3a692] focus:border-[#b08a4e] focus:outline-none [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#f7f3ec]";
const labelClass = "text-xs font-medium text-[#8c7a63]";
const currencies = ["NGN", "USD", "GBP", "EUR"];
const isHttps = (s) => /^https:\/\/\S+$/.test(s);

function TextField({ label, hint, error, className = "", ...props }) {
  return (
    <div className={`grid gap-1 ${className}`}>
      <label className={labelClass}>
        {label}
        <input {...props} className={`${inputClass} mt-1 block`} />
      </label>
      {error ? (
        <p className="text-xs text-[#934c39]" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-[#9a8a74]">{hint}</p>
      )}
    </div>
  );
}

function PackageForm({ edit, busy, onSave, onCancel }) {
  const ref = useRef(null);
  const [price, setPrice] = useState(String(edit.price ?? 0)),
    [currency, setCurrency] = useState(edit.currency || "NGN");
  const options = currencies.includes(currency)
    ? currencies
    : [...currencies, currency];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    el.querySelector("input")?.focus({ preventScroll: true });
  }, []);

  return (
    <form
      ref={ref}
      aria-label={edit.name ? `Edit ${edit.name}` : "New package"}
      className="mt-6 rounded-xl border border-[#c5aa7e] bg-[#fbf8f2] p-6 sm:p-8"
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSave({ ...Object.fromEntries(f), active: f.has("active") });
      }}
    >
      <h3 className="font-display text-lg">
        {edit.name ? `Edit ${edit.name}` : "New package"}
      </h3>
      <div className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <TextField
          label="Package name"
          name="name"
          placeholder="Full-day wedding coverage"
          defaultValue={edit.name}
          required
        />
        <TextField
          label="Category"
          name="category"
          hint="Use Wedding to show it on the wedding page."
          defaultValue={edit.category || "Photography"}
          required
        />
        <TextField
          label="Price"
          name="price"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          hint={
            price !== "" && Number(price) >= 0
              ? `Clients will see ${money(price, currency)}`
              : "Enter 0 if the price is on request."
          }
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
        <div className="grid gap-1">
          <label className={labelClass} htmlFor="pkg-currency">
            Currency
          </label>
          <select
            id="pkg-currency"
            name="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className={`${inputClass} mt-1`}
          >
            {options.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1 sm:col-span-2">
          <label className={labelClass} htmlFor="pkg-description">
            Description
          </label>
          <textarea
            id="pkg-description"
            name="description"
            rows={3}
            placeholder="What is included, how long it takes and what the client receives."
            defaultValue={edit.description}
            className="min-h-24 w-full rounded-md border border-[#cdbfa9] bg-[#fffdf9] p-3 text-base placeholder:text-[#b3a692] focus:border-[#b08a4e] focus:outline-none"
          />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm sm:col-span-2">
          <input
            name="active"
            type="checkbox"
            defaultChecked={edit.active !== false}
            className="size-4 accent-[#241c16]"
          />
          Show this package on the public site
        </label>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button className={primary} disabled={busy}>
          {busy ? "Saving…" : "Save package"}
        </button>
        <button type="button" className={control} onClick={onCancel}>
          Cancel
        </button>
        <span className="text-xs text-[#9a8a74]">Press Esc to close</span>
      </div>
    </form>
  );
}

export default function StudioSettings() {
  const me = useApi("/me"),
    packages = useApi("/studio/packages"),
    settings = useApi("/public/settings");
  const [edit, setEdit] = useState(null),
    [note, setNote] = useState(null),
    [busy, setBusy] = useState(""),
    [logoInput, setLogoInput] = useState(""),
    [logoFailed, setLogoFailed] = useState(false),
    [touched, setTouched] = useState(false);

  const savedLogo = settings.data?.logo_url || "";
  useEffect(() => {
    setLogoInput(savedLogo);
    setTouched(false);
  }, [savedLogo]);

  useEffect(() => {
    document.title = "Packages and studio logo | Hoe Studio";
  }, []);

  useEffect(() => {
    if (note?.type !== "ok") return;
    const t = setTimeout(() => setNote(null), 4500);
    return () => clearTimeout(t);
  }, [note]);

  async function run(key, fn, success) {
    setBusy(key);
    setNote(null);
    try {
      await fn();
      setNote({ type: "ok", text: success });
      packages.reload();
      settings.reload();
      return true;
    } catch (e) {
      setNote({ type: "error", text: e.message });
      return false;
    } finally {
      setBusy("");
    }
  }

  if (me.loading || packages.loading || settings.loading)
    return (
      <main className={shell} aria-busy="true" aria-label="Loading settings">
        <div className="mb-8 h-16 max-w-sm rounded-lg bg-[#e9e0d4] motion-safe:animate-pulse" />
        <div className="mb-6 h-48 rounded-lg bg-[#ede5d9] motion-safe:animate-pulse" />
        <div className="h-40 rounded-lg bg-[#ede5d9] motion-safe:animate-pulse" />
      </main>
    );
  if (me.error || packages.error || settings.error)
    return (
      <main className={shell}>
        <ErrorPanel
          error={me.error || packages.error || settings.error}
          retry={() => {
            me.reload();
            packages.reload();
            settings.reload();
          }}
        />
      </main>
    );

  const list = packages.data,
    published = list.filter((p) => p.active).length;
  const trimmed = logoInput.trim();
  const dirty = trimmed !== savedLogo;
  const logoError =
    touched && trimmed && !isHttps(trimmed)
      ? "The link must start with https://"
      : "";
  const previewUrl = isHttps(trimmed) ? trimmed : savedLogo;

  return (
    <main className={shell}>
      <Link
        to="/studio"
        className="inline-flex min-h-11 items-center gap-2 text-sm text-[#7f5c30] underline-offset-4 hover:text-[#241c16] hover:underline focus-visible:outline-2 focus-visible:outline-[#b08a4e]"
      >
        <Icon name="back" size={16} />
        Studio workspace
      </Link>
      <h1 className="mt-2 font-display text-2xl leading-tight sm:text-3xl">
        Packages & studio logo
      </h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-[#80705d]">
        Manage what clients see on your public site: your logo in the navbar and
        the packages you offer.
      </p>

      <fieldset disabled={!!busy} className="mt-8 min-w-0 border-0 p-0">
        <section
          aria-labelledby="logo-heading"
          className="grid gap-8 border-b border-[#ded4c5] pb-10 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-12"
        >
          <div>
            <h2 id="logo-heading" className="font-display text-xl">
              Studio logo
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#80705d]">
              Shown in the site navbar. Paste the https link to an image of your
              logo. A transparent PNG or SVG works best.
            </p>
          </div>
          <form
            className="grid gap-6"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              setTouched(true);
              if (!isHttps(trimmed)) return;
              run(
                "logo",
                () =>
                  api("/studio/settings", {
                    method: "PUT",
                    body: { logo_url: trimmed },
                  }),
                "Logo saved. It now shows in the navbar.",
              );
            }}
          >
            <div className="flex h-24 items-center justify-center rounded-md border border-dashed border-[#cdbfa9] bg-[#fbf8f2] p-4">
              {previewUrl && !logoFailed ? (
                <img
                  key={previewUrl}
                  src={previewUrl}
                  alt={dirty ? "Logo preview" : "Current studio logo"}
                  className="max-h-full max-w-full object-contain"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <p className="text-sm text-[#9a8a74]">
                  {previewUrl
                    ? "This image could not be loaded. Check the link."
                    : "No logo saved yet."}
                </p>
              )}
            </div>
            <TextField
              label="Logo image link"
              name="logo_url"
              type="url"
              placeholder="https://example.com/logo.png"
              hint={
                dirty && isHttps(trimmed)
                  ? "Preview only. Save to publish it."
                  : "Paste a link, then check the preview above."
              }
              error={logoError}
              value={logoInput}
              onChange={(e) => {
                setLogoInput(e.target.value);
                setLogoFailed(false);
              }}
              onBlur={() => setTouched(true)}
            />
            <div className="flex flex-wrap items-center gap-3">
              <button className={primary} disabled={!dirty || !trimmed}>
                {busy === "logo" ? "Saving…" : "Save logo"}
              </button>
              {dirty && savedLogo && (
                <button
                  type="button"
                  className={control}
                  onClick={() => {
                    setLogoInput(savedLogo);
                    setTouched(false);
                    setLogoFailed(false);
                  }}
                >
                  Undo changes
                </button>
              )}
              {!dirty && savedLogo && (
                <span className="flex items-center gap-2 text-xs text-[#586d43]">
                  <Icon name="check" size={14} />
                  Saved
                </span>
              )}
            </div>
          </form>
        </section>

        <section aria-labelledby="packages-heading" className="pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="packages-heading" className="font-display text-xl">
                Packages
              </h2>
              <p className="mt-2 text-sm text-[#80705d]">
                {list.length
                  ? `${list.length} ${list.length === 1 ? "package" : "packages"}, ${published} shown on the public site.`
                  : "Published packages appear on the public site."}
              </p>
            </div>
            {!edit && (
              <button
                className={primary}
                onClick={() => setEdit({ id: crypto.randomUUID() })}
              >
                <Icon name="plus" size={18} />
                Add package
              </button>
            )}
          </div>

          {edit && (
            <PackageForm
              key={edit.id}
              edit={edit}
              busy={busy === "package"}
              onCancel={() => setEdit(null)}
              onSave={async (body) => {
                const ok = await run(
                  "package",
                  () =>
                    api(`/studio/packages/${edit.id}`, {
                      method: "PUT",
                      body,
                    }),
                  `${body.name} saved.`,
                );
                if (ok) setEdit(null);
              }}
            />
          )}

          {list.length === 0 && !edit ? (
            <div className="mt-8 rounded-md border border-dashed border-[#cdbfa9] px-6 py-14 text-center">
              <h3 className="font-display text-xl">No packages yet</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#80705d]">
                Add your first package so clients can see what you offer and
                what it costs.
              </p>
              <button
                className={`${primary} mt-6`}
                onClick={() => setEdit({ id: crypto.randomUUID() })}
              >
                <Icon name="plus" size={18} />
                Add your first package
              </button>
            </div>
          ) : (
            list.length > 0 && (
              <ul className="mt-6 border-t border-[#e0d6c8]">
                {list.map((p) => (
                  <li
                    key={p.id}
                    className={`grid items-center gap-x-4 gap-y-3 border-b border-[#e9dfd1] px-2 py-4 sm:grid-cols-[minmax(0,1fr)_8rem_11rem_auto] ${edit?.id === p.id ? "bg-[#f4ede1]" : ""}`}
                  >
                    <div className="min-w-0">
                      <h3 className="break-words font-display text-lg leading-snug">
                        {p.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#88745d]">
                        {p.category}
                      </p>
                      {p.description && (
                        <p className="mt-1 line-clamp-1 text-xs text-[#9a8a74]">
                          {p.description}
                        </p>
                      )}
                    </div>
                    <p className="text-base font-medium">
                      {money(p.price, p.currency)}
                    </p>
                    <div
                      role="group"
                      aria-label={`Visibility of ${p.name}`}
                      className="flex w-fit rounded-md border border-[#d8cbb8] p-0.5 text-xs"
                    >
                      {[
                        [true, "Shown"],
                        [false, "Hidden"],
                      ].map(([val, label]) => (
                        <button
                          key={label}
                          aria-pressed={!!p.active === val}
                          disabled={!!busy}
                          onClick={() =>
                            !!p.active !== val &&
                            run(
                              `toggle:${p.id}`,
                              () =>
                                api(`/studio/packages/${p.id}`, {
                                  method: "PUT",
                                  body: {
                                    name: p.name,
                                    category: p.category,
                                    description: p.description || "",
                                    price: p.price,
                                    currency: p.currency,
                                    active: val,
                                  },
                                }),
                              val
                                ? `${p.name} is now shown on the public site.`
                                : `${p.name} is now hidden from the public site.`,
                            )
                          }
                          className={`min-h-9 rounded px-3 transition-colors focus-visible:outline-2 focus-visible:outline-[#b08a4e] disabled:cursor-wait ${!!p.active === val ? "bg-[#e9ddc7] font-medium text-[#241c16]" : "text-[#80705d] hover:bg-[#f1e8da]"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <button
                      className={control}
                      aria-label={`Edit ${p.name}`}
                      onClick={() => {
                        setNote(null);
                        setEdit(p);
                      }}
                    >
                      <Icon name="edit" size={16} />
                      Edit
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}
        </section>
      </fieldset>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center"
      >
        {note && (
          <p
            role={note.type === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-md border p-4 text-sm leading-6 shadow-[0_12px_30px_-12px_#241c1655] ${note.type === "error" ? "border-[#d6aca0] bg-[#f4e6df] text-[#934c39]" : "border-[#cfd8bf] bg-[#eef2e6] text-[#4a5c36]"}`}
          >
            <span>{note.text}</span>
            <button
              aria-label="Dismiss message"
              onClick={() => setNote(null)}
              className="-m-1 p-1 focus-visible:outline-2 focus-visible:outline-[#b08a4e]"
            >
              <Icon name="close" size={14} />
            </button>
          </p>
        )}
      </div>
    </main>
  );
}