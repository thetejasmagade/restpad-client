"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDefaultAppStore } from "@/store/useDefaultAppStore";
import { usePlanStore } from "@/store/usePlanStore";
import { supabase } from "@/utils/supabaseClient";
import { Navbar } from "@/components/base/Navbar";
import { Sidebar } from "@/components/base/Sidebar";
import FullPageLoader from "@/components/base/FullPageLoader";
import { apiHandler } from "@/utils/apiHandler";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const { updateUserInfo } = useDefaultAppStore();
  const loadPlan = usePlanStore((state) => state.load);
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [fullPageLoading, setFullPageLoading] = useState(true);

  const sidebarHandler = () => {
    setSidebarOpen(!isSidebarOpen);
  };

  const closeSidebarHandler = () => {
    if (isSidebarOpen) sidebarHandler();
    else return;
  };

  useEffect(() => {
    getUserFromSupabase();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getUserFromSupabase = async () => {
    // const { error } = await supabase.auth.signOut()
    // setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) router.push("/auth");
    else {
      console.log(user);
      const userInfo = {
        id: user.id,
        email: user.user_metadata.email,
        fullName: user.user_metadata.display_name,
      };
      updateUserInfo(userInfo);
      // Not from user_metadata, which people can change themselves.
      loadPlan();
      if (user && user?.user_metadata?.first_login) {
        // WRITE LOGIC HERE WHAT TO DO WHEN USER COMES AT FIRST AFTER EMAIL VERIFICATION🔥🔥🔥
        try {
          const res = await apiHandler("user/add-user", {
            method: "POST",
            body: JSON.stringify({
              full_name: user.user_metadata.display_name,
            }),
          });
          if (res.status == 201) {
            await supabase.auth.updateUser({
              data: { first_login: false },
            });
          }
        } catch (error) {
          // The app works without it, and the next visit tries again.
          console.error("Registering the user failed:", error);
        }
      }
      setFullPageLoading(false);
    }
    // THIS IS FAKE API REQUEST TO CHECK WHAT TO SEND NEW USER CREATION 🔥🔥🔥🔥
    // const { data, loading, error } = await apiHandler("", {
    //   method: "GET",
    // });
    // console.log(data, loading, error);
  };

  return (
    <>
      {fullPageLoading ? (
        <FullPageLoader />
      ) : (
        // The window never scrolls: the sidebar and navbar stay in place and
        // only the main content scrolls.
        <div className="flex h-dvh overflow-hidden">
          <Sidebar visible={isSidebarOpen} onNavigate={closeSidebarHandler} />
          {/* Dims the page behind the open menu on smaller screens. */}
          {isSidebarOpen && (
            <div
              aria-hidden
              onClick={closeSidebarHandler}
              className="fixed inset-0 z-20 bg-black/40 xl:hidden"
            />
          )}
          <div
            onClick={closeSidebarHandler}
            className="flex h-dvh w-full min-w-0 flex-1 flex-col"
          >
            <Navbar sidebarOpen={isSidebarOpen} handleSidebar={sidebarHandler} />
            {/* relative: screen-reader-only text is positioned, and without a
                positioned parent it would stretch the window and scroll it. */}
            <main className="relative min-h-0 flex-1 overflow-y-auto p-4">
              {children}
            </main>
          </div>
        </div>
      )}
    </>
  );
}
