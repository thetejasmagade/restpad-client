import { usePathname, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import "./Sidebar.css";

interface Props {
  visible: boolean;
  handleSidebar(): unknown;
}

interface Menu {
  id: number;
  name: string;
  icon: string;
  active?: boolean;
  to: string;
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
    icon: "/menu-icons/tasks.svg",
    to: "",
  },
  {
    id: 5,
    name: "Reporting",
    icon: "/menu-icons/reporting.svg",
    to: "",
  },
  {
    id: 6,
    name: "Users",
    icon: "/menu-icons/users.svg",
    to: "",
  },
  {
    id: 7,
    name: "Support",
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

export const Sidebar = (props: Props) => {
  const pathname = usePathname();

  return (
    <aside
      className={`fixed inset-y-0 left-0 overflow-y-auto bg-[#101828] text-white w-[70vw] max-w-72 md:w-[35vw] lg:w-[30vw] xl:w-[15vw] xl:max-w-none xl:h-dvh border-r p-4 transition-transform duration-300 ease-in-out z-30 xl:static ${
        props.visible ? "translate-x-0" : "-translate-x-full xl:translate-x-0"
      }`}
    >
      <Link href="/" className="logo font-semibold">
        💥 RestPad.io
      </Link>
      <div className="mt-6 flex min-h-[calc(100%-3rem)] flex-col justify-between gap-6">
        <ul>
          {menus.map((menu, i) => {
            return i <= 4 ? (
              <Link onClick={props.handleSidebar} href={menu.to} key={i}>
                <li
                  className={`menu cursor-pointer my-2 hover:bg-[#344054] pl-4 ${
                    pathname == menu.to ? "active"
                      : ""
                  }`}
                >
                  <Image
                    width={24}
                    height={24}
                    src={menu.icon}
                    alt={menu.name}
                  />
                  <span className="text-left text-[14px]">{menu.name}</span>
                </li>
              </Link>
            ) : (
              ""
            );
          })}
        </ul>

        <ul>
          {menus.map((menu, i) => {
            return i > 4 ? (
              <Link onClick={props.handleSidebar} href={menu.to} key={i}>
                <li
                  className={`menu cursor-pointer my-2 hover:bg-[#344054] pl-4 ${
                    menu.to && pathname == menu.to ? "active" : ""
                  }`}
                  key={i}
                >
                  <Image
                    width={24}
                    height={24}
                    src={menu.icon}
                    alt={menu.name}
                  />
                  <span className="text-left text-[14px]">{menu.name}</span>
                </li>
              </Link>
            ) : (
              ""
            );
          })}
        </ul>
      </div>
    </aside>
  );
};
