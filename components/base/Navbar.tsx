import { Menu } from "lucide-react";
import { AccountMenu } from "./AccountMenu";
import { GlobalSearch } from "./GlobalSearch";

interface Props {
  sidebarOpen: boolean;
  handleSidebar(): unknown;
}

export const Navbar = ({ sidebarOpen, handleSidebar }: Props) => (
  <header
    className="flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-gray-50 px-4"
  >
    <button
      type="button"
      onClick={(e) => {
        // The page behind closes the menu on click; this button toggles it.
        e.stopPropagation();
        handleSidebar();
      }}
      aria-label={sidebarOpen ? "Close menu" : "Open menu"}
      aria-expanded={sidebarOpen}
      className="-ml-2 rounded-md p-2 text-slate-600 outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-400 xl:hidden"
    >
      <Menu size={22} aria-hidden />
    </button>
    <div className="flex flex-1 justify-end md:justify-start">
      <GlobalSearch />
    </div>
    <AccountMenu />
  </header>
);
