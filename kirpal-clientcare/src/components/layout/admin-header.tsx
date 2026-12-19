"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { LogOut, Moon, Sun, Bell } from "lucide-react";
import { useTheme } from "next-themes";
import type { Profile } from "@/types";

interface AdminHeaderProps {
  profile: Profile;
}

export function AdminHeader({ profile }: AdminHeaderProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  }

  return (
    <header className="h-16 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-6 shrink-0">
      <div>
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
          Welcome back, {profile.full_name?.split(" ")[0] || "Admin"}
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">Administrator</p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="text-gray-500 hover:text-gray-700"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-700">
          <Bell className="h-4 w-4" />
        </Button>
        <div className="w-px h-5 bg-gray-200 dark:bg-gray-700" />
        <div className="flex items-center gap-2 mr-2">
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
            <span className="text-white text-xs font-semibold">
              {(profile.full_name || profile.email)[0].toUpperCase()}
            </span>
          </div>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300 hidden sm:block">
            {profile.full_name || profile.email}
          </span>
        </div>
        <Button variant="ghost" size="icon" onClick={handleSignOut} className="text-gray-500 hover:text-red-600">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
