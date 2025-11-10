"use client";
import { ANONYMOUS_COOKIE_NAME } from "lib/auth/session";
import { LogOut, User } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

/**
 * Prevents automatic re-sign-in by removing the anonymous session cookie.
 *
 * Clears the cookie identified by `ANONYMOUS_COOKIE_NAME` so the client will no longer attempt anonymous sign-in.
 */
function clearAnonymousCookie() {
  document.cookie = `${ANONYMOUS_COOKIE_NAME}=; Path=/; SameSite=Lax; Max-Age=0;`;
}

/**
 * Render a profile action control that shows a Sign In link for anonymous or unauthenticated users, or an avatar dropdown for authenticated users.
 *
 * The avatar dropdown shows the user's email (or "No email"), a "My Account" link, and a "Sign out" action that clears the anonymous cookie and signs the user out.
 *
 * @returns A React element: a Sign In button when there is no session or the user is anonymous; otherwise an avatar button that opens the account dropdown described above.
 */
function ProfileButton() {
  const { data: session } = useSession();
  const handleSignOut = async () => {
    clearAnonymousCookie();
    await signOut({ redirect: false });
    window.location.reload();
  };

  if (!session || session.user.isAnonymous)
    return (
      <Button asChild variant="outline" size="sm">
        <Link href={"/auth/sign-in"} className="flex items-center gap-2">
          <User className="h-4 w-4" />
          Sign In
        </Link>
      </Button>
    );

  const initials =
    session.user.name
      ?.split(" ")
      .map((name) => name.charAt(0)?.toUpperCase())
      .join("") ||
    session.user.email?.charAt(0)?.toUpperCase() ||
    "?";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 rounded-full cursor-pointer">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <div className="flex items-center justify-start gap-2 p-2">
          <div className="flex flex-col space-y-1 leading-none">
            <p className="font-medium text-sm">{session.user.email || "No email"}</p>
            <p className="text-xs text-muted-foreground">Account</p>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={"/auth/account"} className="flex items-center cursor-pointer">
            <User className="mr-2 h-4 w-4" />
            <span>My Account</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut} className="text-red-600 cursor-pointer">
          <LogOut className="mr-2 h-4 w-4" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default ProfileButton;
