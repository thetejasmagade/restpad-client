import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  BarChart3,
  CreditCard,
  LayoutDashboard,
  Boxes,
  LifeBuoy,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import { SERVICES } from "./services";

interface Props {
  visible: boolean;
  /** Closes the menu on smaller screens after choosing a page. */
  onNavigate(): unknown;
}

interface Item {
  name: string;
  icon: LucideIcon;
  /** Planned items have no page yet. */
  href?: string;
  /** Also current on pages below it, such as /app/mock-apis/new. */
  nested?: boolean;
}

interface Group {
  /** Groups without a heading sit at the top. */
  heading?: string;
  items: Item[];
}

const GROUPS: Group[] = [
  {
    items: [
      { name: "Dashboard", icon: LayoutDashboard, href: "/app" },
      { name: "All services", icon: Boxes, href: "/app/services" },
    ],
  },
  {
    heading: "Services",
    items: SERVICES.map(({ name, icon, href }) => ({
      name,
      icon,
      href,
      nested: true,
    })),
  },
  {
    heading: "Account",
    items: [
      { name: "Billing", icon: CreditCard, href: "/app/billing" },
      { name: "Usage", icon: BarChart3, href: "/app/usage" },
      { name: "Team", icon: Users },
      { name: "Support", icon: LifeBuoy },
      { name: "Settings", icon: Settings, href: "/app/settings" },
    ],
  },
];

const itemClass =
  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors";

const isCurrent = (pathname: string, { href, nested }: Item) =>
  !!href &&
  (pathname === href || (!!nested && pathname.startsWith(`${href}/`)));

export const Sidebar = (props: Props) => {
  const pathname = usePathname();

  return (
    <aside
      className={`fixed inset-y-0 left-0 overflow-y-auto bg-[#101828] text-white w-[70vw] max-w-72 md:w-[35vw] lg:w-[30vw] xl:w-64 xl:shrink-0 xl:h-dvh border-r p-4 transition-transform duration-300 ease-in-out z-30 xl:static ${
        props.visible ? "translate-x-0" : "-translate-x-full xl:translate-x-0"
      }`}
    >
      <Link
        href="/"
        className="logo rounded-md font-semibold outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      >
        💥 RestPad.io
      </Link>
      <nav aria-label="Main" className="mt-6 space-y-6">
        {GROUPS.map(({ heading, items }, i) => (
          <div key={heading ?? i}>
            {heading && (
              <h2
                id={`nav-${heading.toLowerCase()}`}
                className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400"
              >
                {heading}
              </h2>
            )}
            <ul
              aria-labelledby={heading ? `nav-${heading.toLowerCase()}` : undefined}
              className="space-y-0.5"
            >
              {items.map((item) => {
                const Icon = item.icon;
                if (!item.href) {
                  return (
                    <li key={item.name}>
                      <span
                        className={`${itemClass} cursor-default text-slate-400`}
                      >
                        <Icon size={18} className="opacity-60" aria-hidden />
                        <span className="truncate">{item.name}</span>
                        <span className="ml-auto rounded px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-400 ring-1 ring-inset ring-slate-600">
                          <span aria-hidden>Soon</span>
                          <span className="sr-only">coming soon</span>
                        </span>
                      </span>
                    </li>
                  );
                }
                const current = isCurrent(pathname, item);
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      onClick={props.onNavigate}
                      aria-current={current ? "page" : undefined}
                      className={`${itemClass} outline-none hover:bg-[#344054] focus-visible:ring-2 focus-visible:ring-sky-400 ${
                        current
                          ? "bg-[#344054] font-medium text-white"
                          : "text-slate-200"
                      }`}
                    >
                      <Icon size={18} aria-hidden />
                      {item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
};
