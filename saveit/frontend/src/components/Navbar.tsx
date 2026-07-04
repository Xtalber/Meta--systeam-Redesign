import { Link, useNavigate } from "react-router-dom";
import { Bookmark, Home, FolderHeart, LogOut } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  return (
    <nav className="sticky top-0 z-40 border-b border-neutral-800/80 bg-neutral-950/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent text-white">S</span>
          SaveIt
        </Link>

        {user && (
          <div className="flex items-center gap-1 sm:gap-2">
            <NavLink to="/" icon={<Home size={18} />} label="Feed" />
            <NavLink to="/saved" icon={<Bookmark size={18} />} label="Saved" />
            <NavLink to="/collections" icon={<FolderHeart size={18} />} label="Collections" />
            <button
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="ml-1 flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-neutral-400 transition hover:bg-neutral-900 hover:text-red-400"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

function NavLink({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-neutral-300 transition hover:bg-neutral-900 hover:text-white"
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}
