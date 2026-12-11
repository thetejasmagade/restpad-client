import { useMemo } from "react";
import { createAvatar } from "@dicebear/core";
import { lorelei } from "@dicebear/collection";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

/** A drawn face made from the name, so it changes with it. */
export const UserAvatar = ({
  name,
  className,
}: {
  name: string;
  className?: string;
}) => {
  const src = useMemo(
    () =>
      createAvatar(lorelei, {
        seed: name,
        backgroundType: ["solid"],
        backgroundColor: ["ebebeb"],
      }).toDataUriSync(),
    [name]
  );
  return (
    <Avatar className={cn("shrink-0", className)}>
      <AvatarImage src={src} alt="" />
      <AvatarFallback>{initials(name) || "?"}</AvatarFallback>
    </Avatar>
  );
};
