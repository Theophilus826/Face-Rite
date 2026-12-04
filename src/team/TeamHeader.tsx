
import { useSelector } from "react-redux";
import { Menu, Bell, ChevronDown, UserCircle } from "lucide-react";

import type { RootState } from "../app/store";

interface TeamHeaderProps {
  onMenuClick: () => void;
}

export default function TeamHeader({
  onMenuClick,
}: TeamHeaderProps) {
  const user = useSelector(
    (state: RootState) => state.auth.user
  );

  const name = user?.name || user?.fullName || "Team Manager";

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={24} />
        </button>

        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Team Portal
          </h2>

          <p className="hidden text-xs text-slate-500 sm:block">
            Manage your football team
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-5">
        <button className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100">
          <Bell size={21} />

          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-700">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={name}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <UserCircle size={25} />
            )}
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-slate-900">
              {name}
            </p>

            <p className="text-xs text-slate-500">
              Team Manager
            </p>
          </div>

          <ChevronDown
            size={17}
            className="hidden text-slate-400 sm:block"
          />
        </div>
      </div>
    </header>
  );
}
