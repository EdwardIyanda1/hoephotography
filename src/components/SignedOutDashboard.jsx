import { Link, useLocation } from "react-router-dom";
import Icon from "./DriveIcon";

const steps = [
  {
    title: "Get invited",
    body: "The studio adds your email when a project is ready, or the project owner adds you as a recipient.",
  },
  {
    title: "Request a sign-in code",
    body: "Enter that email on the sign-in page. We send a six-digit code to your inbox. There is no password to remember.",
  },
  {
    title: "Open your projects",
    body: "Each project shows your role and approval status. Files open as soon as your access is approved.",
  },
];

const button =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b08a4e]";

export default function SignedOutDashboard({ studio = false }) {
  const { pathname } = useLocation();
  const next = encodeURIComponent(pathname);

  return (
    <main className="mx-auto min-h-[75vh] max-w-[1360px] px-4 pb-20 pt-28 font-body text-[#241c16] sm:px-8 sm:pt-32 lg:px-12">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-20">
        <section aria-labelledby="signed-out-heading" className="max-w-xl">
          <h1
            id="signed-out-heading"
            className="font-display text-4xl leading-[1.1] sm:text-5xl"
          >
            {studio
              ? "Sign in to the studio workspace"
              : "Sign in to see your projects"}
          </h1>
          <p className="mt-6 text-base leading-8 text-[#66594e]">
            {studio
              ? "The workspace is where the Hoe Studio team organizes projects, manages who can see them and delivers finished photographs and films."
              : "Your photographs, films and project details are kept private. Sign in with the email the studio invited to view what has been shared with you."}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to={`/login?next=${next}`}
              className={`${button} border-[#241c16] bg-[#241c16] text-[#fbf8f2] hover:bg-[#46372a]`}
            >
              Send me a sign-in code
            </Link>
            <Link
              to="/contact"
              className={`${button} border-[#d8cbb8] hover:bg-[#eee5d7]`}
            >
              Ask the studio for access
            </Link>
          </div>
          <p className="mt-8 flex max-w-md items-start gap-3 text-sm leading-6 text-[#80705d]">
            <span className="mt-0.5 shrink-0 text-[#8d6c3d]">
              <Icon name="lock" size={16} />
            </span>
            Project files stay locked until the studio approves your access, even
            after you sign in.
          </p>
        </section>

        {/* <section
          aria-labelledby="how-access-heading"
          className="rounded-xl border border-[#e0d6c8] bg-[#fbf8f2] p-6 sm:p-8"
        >
          <h2 id="how-access-heading" className="font-display text-2xl">
            How access works
          </h2>
          <ol className="mt-6 grid gap-6">
            {steps.map((step, i) => (
              <li key={step.title} className="grid grid-cols-[2rem_1fr] gap-4">
                <span
                  aria-hidden="true"
                  className="flex size-8 items-center justify-center rounded-md border border-[#d8cbb8] bg-[#f2ece2] text-sm font-medium text-[#7f5c30]"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-base font-medium">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-[#80705d]">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-8 border-t border-[#e9dfd1] pt-5 text-xs leading-6 text-[#8d7c66]">
            By signing in you agree to our{" "}
            <Link className="underline underline-offset-4" to="/terms">
              Terms and Conditions
            </Link>{" "}
            and{" "}
            <Link className="underline underline-offset-4" to="/privacy">
              Privacy Policy
            </Link>
            .
          </p>
        </section> */}
      </div>
    </main>
  );
}