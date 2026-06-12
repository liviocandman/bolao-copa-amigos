"use client";

import Image from "next/image";
import { useState } from "react";

type RankingAvatarProps = {
  name: string;
  avatarUrl: string | null;
};

export function RankingAvatar({ name, avatarUrl }: RankingAvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);

  if (avatarUrl && !imageFailed) {
    return (
      <Image
        src={avatarUrl}
        alt=""
        width={32}
        height={32}
        className="h-8 w-8 flex-none rounded-full border border-line object-cover"
        referrerPolicy="no-referrer"
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <span
      className="flex h-8 w-8 flex-none items-center justify-center rounded-full border border-line bg-field text-xs font-bold uppercase text-muted"
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.at(0) ?? "?";
  const second = parts.length > 1 ? parts.at(-1)?.at(0) : "";

  return `${first}${second ?? ""}`.toLocaleUpperCase("pt-BR");
}
