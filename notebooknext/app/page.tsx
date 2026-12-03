export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-8 sm:p-10">
          <div className="flex items-center gap-3">
            <img src="/pocket-notebook-logo.svg" alt="Pocket Notebook Logo" className="h-10 w-10" />
            <span className="font-display text-2xl font-bold text-gray-900">Pocket Notebook</span>
          </div>

          <h1 className="mt-8 font-display text-4xl font-bold text-gray-900">Log in</h1>
          <p className="mt-2 text-lg text-gray-600">Your notes, on every device.</p>

          <form className="mt-8 flex flex-col">
            <label htmlFor="email" className="text-sm font-semibold text-gray-700">Email</label>
            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              className="mt-2 rounded-xl border border-gray-300 px-4 py-3 text-gray-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />

            <label htmlFor="password" className="mt-6 text-sm font-semibold text-gray-700">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              className="mt-2 rounded-xl border border-gray-300 px-4 py-3 text-gray-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />

            <button
              type="submit"
              className="mt-8 rounded-xl bg-indigo-700 py-3 text-lg font-semibold text-white hover:bg-indigo-800"
            >
              Log in
            </button>
          </form>
          <p className="mt-6 text-center text-gray-600">
            No account yet? <a className="text-indigo-700 underline hover:text-indigo-800">Create one</a>
          </p>
        </div>
    </div>
  );
}
