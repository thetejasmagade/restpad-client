import { Input } from "@/components/ui/input";
import Image from "next/image";
import { AccountMenu } from "./AccountMenu";

interface Props {
  handleSidebar(): unknown;
}

export const Navbar = (props: Props) => {
  return (
    <nav>
      <div className="bg-gray-50 flex items-center justify-between h-[6vh] xl:h-[8vh] px-4 py-1 border-b">
        <button onClick={props.handleSidebar} className="block xl:hidden">
          <Image
            src="/menu-icons/hamburger.svg"
            alt="hamburger"
            width={24}
            height={24}
          />
        </button>
        <div className="search hidden md:block">
          <Input
            className="w-[381px] h-[34px] bg-[#efefef78] p-4 rounded-lg text-sm"
            type="text"
            placeholder="Search Something...."
          />
        </div>
        <AccountMenu />
      </div>
    </nav>
  );
};
