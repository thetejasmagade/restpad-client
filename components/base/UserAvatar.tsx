import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

// DiceBear is about 50 kB gzipped and only draws a picture, so it loads after
// the page instead of with it. Every avatar shares the one download.
let drawing: Promise<(name: string) => string> | null = null;
const loadDrawing = () =>
  (drawing ??= Promise.all([
    import("@dicebear/core"),
    import("@dicebear/collection"),
  ]).then(
    ([{ createAvatar }, { lorelei }]) =>
      (name: string) =>
        createAvatar(lorelei, {
          seed: name,
          backgroundType: ["solid"],
          backgroundColor: ["ebebeb"],
        }).toDataUriSync()
  ));

/** A drawn face made from the name, so it changes with it. The initials
 * show until the drawing is ready. */
export const UserAvatar = ({
  name,
  className,
}: {
  name: string;
  className?: string;
}) => {
  const [src, setSrc] = useState<string | undefined>();

  useEffect(() => {
    let current = true;
    loadDrawing().then((draw) => {
      if (current) setSrc(draw(name));
    });
    return () => {
      current = false;
    };
  }, [name]);

  return (
    <Avatar className={cn("shrink-0", className)}>
      {src && <AvatarImage src={src} alt="" />}
      <AvatarFallback className="bg-slate-100 text-xs font-medium text-slate-600">
        {initials(name) || "?"}
      </AvatarFallback>
    </Avatar>
  );
};
