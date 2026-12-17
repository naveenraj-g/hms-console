"use client";

import { useState } from "react";
import { ChevronsUpDownIcon, LogOutIcon, PaletteIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { signOut } from "@/modules/shared/client/auth/auth-client";

export interface AccountUser {
  name: string;
  email: string;
  image?: string | null;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

/** Signed-in user at the bottom of the sidebar: profile, appearance settings, sign out. */
export function AccountMenu({ user }: { user: AccountUser }) {
  const t = useTranslations("nav");
  const nav = useTranslations("appearance.nav");
  const auth = useTranslations("auth.buttons");
  const router = useRouter();
  const { isMobile } = useSidebar();
  const [signingOut, setSigningOut] = useState(false);

  const identity = (
    <>
      <Avatar className="size-8">
        {user.image ? <AvatarImage src={user.image} alt="" /> : null}
        <AvatarFallback>{initials(user.name) || "?"}</AvatarFallback>
      </Avatar>
      <div className="grid flex-1 text-start leading-tight">
        <span className="truncate text-sm font-medium">{user.name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {user.email}
        </span>
      </div>
    </>
  );

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<SidebarMenuButton size="lg" aria-label={t("user.menu")} />}
          >
            {identity}
            <ChevronsUpDownIcon
              aria-hidden="true"
              className="ms-auto size-4 text-muted-foreground"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            side={isMobile ? "bottom" : "right"}
            sideOffset={8}
            className="min-w-56"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-2 py-1.5">
                {identity}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                render={<Link href="/console/settings/appearance" />}
              >
                <PaletteIcon aria-hidden="true" />
                {nav("appearance")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={signingOut}
              onClick={async () => {
                setSigningOut(true);
                if (await signOut()) return;
                router.replace("/");
                router.refresh();
              }}
            >
              <LogOutIcon aria-hidden="true" />
              {signingOut ? auth("signingOut") : auth("signOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
