import { SidebarContent, SidebarGroup, SidebarHeader, SidebarMenu, SidebarMenuItem } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

/** Shown while the menu loads (it waits for IAM), so the sidebar never jumps in from nothing. */
export function SidebarBodySkeleton() {
  return (
    <>
      <SidebarHeader>
        <div className="flex items-center gap-2 p-2">
          <Skeleton className="size-8 rounded-lg" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {[[70, 55, 80], [60, 75]].map((widths, group) => (
          <SidebarGroup key={group}>
            {/* Fixed widths: the shadcn SidebarMenuSkeleton uses Math.random(), which Cache Components rejects. */}
            <SidebarMenu>
              {widths.map((width, row) => (
                <SidebarMenuItem key={row}>
                  <div className="flex h-8 items-center gap-2 px-2">
                    <Skeleton className="size-4 rounded-md" />
                    <Skeleton className="h-4" style={{ width: `${width}%` }} />
                  </div>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </>
  );
}

export function AccountSkeleton() {
  return (
    <div className="flex items-center gap-2 p-2">
      <Skeleton className="size-8 rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
    </div>
  );
}
