import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

interface Props {
  visible: boolean;
  /** Closes the menu on smaller screens after choosing a page. */
  onNavigate(): unknown;
}

interface Menu {
  id: number;
  name: string;
  icon: string;
  to: string;
  /** Planned, with no page yet. */
  soon?: boolean;
}

type Menus = Array<Menu>;

const menus: Menus = [
  {
    id: 0,
    name: "Dashboard",
    icon: "/menu-icons/dashboard.svg",
    to: "/app",
  },
  {
    id: 2,
    name: "Services",
    icon: "/menu-icons/projects.svg",
    to: "/app/services",
  },
  {
    id: 3,
    name: "API Builder",
    icon: "/menu-icons/api-builder.svg",
    to: "/app/api-builder",
  },
  {
    id: 4,
    name: "Billing",
    soon: true,
    icon: "/menu-icons/tasks.svg",
    to: "",
  },
  {
    id: 5,
    name: "Reporting",
    soon: true,
    icon: "/menu-icons/reporting.svg",
    to: "",
  },
  {
    id: 6,
    name: "Users",
    soon: true,
    icon: "/menu-icons/users.svg",
    to: "",
  },
  {
    id: 7,
    name: "Support",
    soon: true,
    icon: "/menu-icons/support.svg",
    to: "",
  },
  {
    id: 8,
    name: "Settings",
    icon: "/menu-icons/settings.svg",
    to: "/app/settings",
  },
];

const itemClass =
  "flex items-center gap-4 rounded-md px-4 py-2 text-sm transition-colors";

const MenuList = ({
  items,
  pathname,
  onNavigate,
}: {
  items: Menus;
  pathname: string;
  onNavigate(): unknown;
}) => (
  <ul className="space-y-1">
    {items.map((menu) => {
      // The label names the item, so the icon is decoration.
      const icon = (
        <Image width={22} height={22} src={menu.icon} alt="" aria-hidden />
      );
      if (menu.soon) {
        return (
          <li key={menu.id}>
            <span
              className={`${itemClass} cursor-default text-slate-400 [&>img]:opacity-50`}
            >
              {icon}
              <span>{menu.name}</span>
              <span className="ml-auto rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400 ring-1 ring-inset ring-slate-600">
                <span aria-hidden>Soon</span>
                <span className="sr-only">coming soon</span>
              </span>
            </span>
          </li>
        );
      }
      const current = pathname === menu.to;
      return (
        <li key={menu.id}>
          <Link
            href={menu.to}
            onClick={onNavigate}
            aria-current={current ? "page" : undefined}
            className={`${itemClass} outline-none hover:bg-[#344054] focus-visible:ring-2 focus-visible:ring-orange-400 ${
              current
                ? "bg-orange-500/20 font-medium text-white hover:bg-orange-500/25"
                : "text-slate-200"
            }`}
          >
            {icon}
            {menu.name}
          </Link>
        </li>
      );
    })}
  </ul>
);

export const Sidebar = (props: Props) => {
  const pathname = usePathname();

  return (
    <aside
      className={`fixed inset-y-0 left-0 overflow-y-auto bg-[#101828] text-white w-[70vw] max-w-72 md:w-[35vw] lg:w-[30vw] xl:w-[15vw] xl:max-w-none xl:h-dvh border-r p-4 transition-transform duration-300 ease-in-out z-30 xl:static ${
        props.visible ? "translate-x-0" : "-translate-x-full xl:translate-x-0"
      }`}
    >
      <Link
        href="/"
        className="logo rounded-md font-semibold outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
      >
        💥 RestPad.io
      </Link>
      <nav
        aria-label="Main"
        className="mt-6 flex min-h-[calc(100%-3rem)] flex-col justify-between gap-6"
      >
        <MenuList
          items={menus.slice(0, 5)}
          pathname={pathname}
          onNavigate={props.onNavigate}
        />
        <MenuList
          items={menus.slice(5)}
          pathname={pathname}
          onNavigate={props.onNavigate}
        />
      </nav>
    </aside>
  );
};
