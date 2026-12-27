import { logout } from "@/app/auth/actions";

export function LogoutButton({
  collapsed = false,
}: {
  collapsed?: boolean;
}) {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="nav-link w-full"
        aria-label="Sair"
        title={collapsed ? "Sair" : undefined}
      >
        <span aria-hidden="true">⎋</span>
        <span className={`sidebar-label ${collapsed ? "sr-only" : ""}`.trim()}>
          Sair
        </span>
      </button>
    </form>
  );
}
