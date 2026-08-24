export interface User {
  id: number;
  username: string;
  email: string;
  role: string;
}

let cachedUser: User | null | undefined;

export async function getUser(): Promise<User | null> {
  if (cachedUser !== undefined) return cachedUser;
  try {
    const res = await fetch("/api/auth/me", { credentials: "include" });
    if (!res.ok) return (cachedUser = null);
    const data = await res.json();
    return (cachedUser = data.user ?? null);
  } catch {
    return (cachedUser = null);
  }
}

export function setUser(user: User) { cachedUser = user; }
export async function clearUser() {
  cachedUser = null;
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => {});
}