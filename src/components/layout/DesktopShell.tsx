import React from 'react';

interface DesktopShellProps {
  leftPane: React.ReactNode;
  rightPane: React.ReactNode;
  showRightOnMobile?: boolean;
}

export const DesktopShell: React.FC<DesktopShellProps> = ({
  leftPane,
  rightPane,
  showRightOnMobile = false,
}) => {
  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#FFF8F1] dark:bg-[#0B141A]">
      <aside
        className={`${
          showRightOnMobile ? 'hidden md:flex' : 'flex'
        } h-full w-full flex-col border-e border-black/10 bg-white md:w-[370px] md:shrink-0 lg:w-[400px] dark:border-white/10 dark:bg-[#111B21]`}
      >
        {leftPane}
      </aside>
      <main
        className={`${
          showRightOnMobile ? 'flex' : 'hidden md:flex'
        } h-full min-w-0 flex-1 flex-col bg-[#FFF8F1] dark:bg-[#0B141A]`}
      >
        {rightPane}
      </main>
    </div>
  );
};
