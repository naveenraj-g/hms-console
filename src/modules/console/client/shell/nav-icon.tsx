import {
  BedDoubleIcon,
  BriefcaseMedicalIcon,
  Building2Icon,
  CalendarClockIcon,
  CalendarPlusIcon,
  CircleIcon,
  ClipboardListIcon,
  CpuIcon,
  FileTextIcon,
  FlaskConicalIcon,
  HeartPulseIcon,
  ReceiptIcon,
  ScanLineIcon,
  HospitalIcon,
  LayoutDashboardIcon,
  LayoutGridIcon,
  ListChecksIcon,
  MapPinIcon,
  PaletteIcon,
  PillIcon,
  Settings2Icon,
  SquarePenIcon,
  StethoscopeIcon,
  Table2Icon,
  TestTubeIcon,
  UserCogIcon,
  UsersIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";

/**
 * Icon names come from IAM as strings ("layout-dashboard"), so only names listed here can be
 * shown (importing every icon would add them all to the bundle). Add a name when a menu needs it;
 * an unknown name shows a plain dot instead of breaking the menu.
 */
const ICONS: Record<string, LucideIcon> = {
  "bed-double": BedDoubleIcon,
  "briefcase-medical": BriefcaseMedicalIcon,
  "building-2": Building2Icon,
  "calendar-clock": CalendarClockIcon,
  "calendar-plus": CalendarPlusIcon,
  "clipboard-list": ClipboardListIcon,
  cpu: CpuIcon,
  "file-text": FileTextIcon,
  "flask-conical": FlaskConicalIcon,
  receipt: ReceiptIcon,
  "scan-line": ScanLineIcon,
  hospital: HospitalIcon,
  "layout-dashboard": LayoutDashboardIcon,
  "layout-grid": LayoutGridIcon,
  "list-checks": ListChecksIcon,
  "map-pin": MapPinIcon,
  palette: PaletteIcon,
  pill: PillIcon,
  "settings-2": Settings2Icon,
  "square-pen": SquarePenIcon,
  stethoscope: StethoscopeIcon,
  "heart-pulse": HeartPulseIcon,
  "table-2": Table2Icon,
  "test-tube": TestTubeIcon,
  "user-cog": UserCogIcon,
  users: UsersIcon,
  wallet: WalletIcon,
};

export function NavIcon({ name, className }: { name?: string; className?: string }) {
  const Icon = (name && ICONS[name]) || CircleIcon;
  return <Icon aria-hidden="true" className={className} />;
}
