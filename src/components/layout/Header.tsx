import { Link, NavLink } from "react-router-dom";

export default function Header() {
  return (
    <header className="border-b bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/60">
      <div className="container flex items-center justify-between h-14">
        <Link to="/" className="font-semibold">AI Resume Tailor</Link>
        <nav className="flex items-center gap-6 text-sm">
          <NavLink to="/" className={({ isActive }) => isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"}>Builder</NavLink>
          <NavLink to="/profile" className={({ isActive }) => isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"}>Profile</NavLink>
        </nav>
        <div className="w-8 h-8 rounded-full overflow-hidden border">
          <img src="/favicon.ico" alt="avatar" className="w-full h-full object-cover" />
        </div>
      </div>
    </header>
  );
}


