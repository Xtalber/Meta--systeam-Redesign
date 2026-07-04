import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

export default function Signup() {
  const [form, setForm] = useState({ email: "", username: "", displayName: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const setSession = useAuthStore((s) => s.setSession);
  const navigate = useNavigate();

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post("/auth/signup", form);
      setSession(res.data.user, res.data.token);
      navigate("/");
    } catch (err: any) {
      setError(err?.response?.data?.error?.message ?? "Sign up failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm animate-fade-in rounded-2xl border border-neutral-800 bg-neutral-900 p-6">
        <h1 className="mb-5 text-xl font-semibold">Create your account</h1>

        {(["displayName", "username", "email"] as const).map((field) => (
          <div key={field} className="mb-3">
            <label className="mb-1 block text-sm capitalize text-neutral-400">{field === "displayName" ? "Display name" : field}</label>
            <input
              required
              type={field === "email" ? "email" : "text"}
              value={form[field]}
              onChange={(e) => update(field, e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 outline-none focus:border-accent"
            />
          </div>
        ))}

        <label className="mb-1 block text-sm text-neutral-400">Password (min 8 chars)</label>
        <input
          required
          type="password"
          minLength={8}
          value={form.password}
          onChange={(e) => update("password", e.target.value)}
          className="mb-4 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 outline-none focus:border-accent"
        />

        {error && <p className="mb-3 text-sm text-red-400">{error}</p>}

        <button disabled={loading} className="w-full rounded-lg bg-accent py-2.5 font-medium text-white transition hover:bg-accent-dark disabled:opacity-50">
          {loading ? "Creating account..." : "Sign up"}
        </button>

        <p className="mt-4 text-center text-sm text-neutral-400">
          Already have an account?{" "}
          <Link to="/login" className="text-accent hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
