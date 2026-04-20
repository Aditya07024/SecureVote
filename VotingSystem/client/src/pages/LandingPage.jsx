import { Link } from 'react-router-dom';
import emblemUrl from '../../emblem.jpg';

const roadmapSteps = [
  {
    title: 'Voter Signup',
    detail: 'A voter registers with identity details, OTP verification, fingerprint, and face capture.',
  },
  {
    title: 'Party Signup',
    detail: 'A party creates its account and submits candidate and party details for review.',
  },
  {
    title: 'Commission Review',
    detail: 'The Election Commission schedules elections and approves parties and candidates.',
  },
  {
    title: 'Secure Voting',
    detail: 'Eligible voters open their constituency ballot and cast one biometric-verified vote.',
  },
  {
    title: 'Result Publishing',
    detail: 'The commission publishes the final tally, and the public result page displays it.',
  },
];

const LandingPage = () => (
  <div className="min-h-screen bg-slate-50 text-slate-950">
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-blue-600">National Voting Portal</p>
          <h1 className="mt-2 text-2xl font-semibold">Election Management and Secure Voting</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:border-blue-300 hover:text-blue-700" to="/login?role=voter">Voter Login</Link>
          <Link className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:border-emerald-300 hover:text-emerald-700" to="/login?role=party">Party Login</Link>
          <Link className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:border-amber-300 hover:text-amber-700" to="/login?role=admin">Admin Login</Link>
          <Link className="rounded-full bg-blue-600 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-500" to="/register">Voter Register</Link>
          <Link className="rounded-full bg-slate-950 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-800" to="/results">View Result</Link>
        </div>
      </div>
    </header>

    <main className="mx-auto max-w-7xl px-6 py-12">
      <section className="grid gap-10 lg:grid-cols-[1fr_1.05fr]">
        <div className="flex min-h-96 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex w-full items-center justify-center">
            <img
              src={emblemUrl}
              alt="National emblem"
              className="h-full max-h-96 w-full object-contain drop-shadow-sm"
            />
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm uppercase tracking-[0.3em] text-blue-600">Roadmap</p>
          <h2 className="mt-3 text-3xl font-semibold">How the election flow works</h2>

          <div className="mt-8 space-y-5">
            {roadmapSteps.map((step, index) => (
              <div key={step.title} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                    {index + 1}
                  </div>
                  {index < roadmapSteps.length - 1 ? <div className="h-full w-px bg-slate-200" /> : null}
                </div>
                <div className="pb-5">
                  <h3 className="text-lg font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{step.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  </div>
);

export default LandingPage;
