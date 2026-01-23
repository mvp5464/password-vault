// import { Moon, Sun, ShieldCheck, LogOut, KeyRound } from "lucide-react";
// import { Button } from "./ui/button";
// import { Badge } from "./ui/badge";
// import { useEffect, useState } from "react";

// interface NavbarProps {
//   loggedIn: boolean;
//   onLogout: () => void;
// }

// export function Navbar({ loggedIn, onLogout }: NavbarProps) {
//   const [darkMode, setDarkMode] = useState(true);

//   // Apply dark mode on mount
//   useEffect(() => {
//     const saved = localStorage.getItem("theme");

//     if (saved) {
//       // Use stored value
//       const isDark = saved === "dark";
//       setDarkMode(isDark);

//       if (isDark) {
//         document.documentElement.classList.add("dark");
//       } else {
//         document.documentElement.classList.remove("dark");
//       }
//     } else {
//       // Default: dark mode
//       setDarkMode(true);
//       document.documentElement.classList.add("dark");
//       localStorage.setItem("theme", "dark");
//     }
//   }, []);

//   useEffect(() => {
//     if (darkMode) {
//       document.documentElement.classList.add("dark");
//       localStorage.setItem("theme", "dark");
//     } else {
//       document.documentElement.classList.remove("dark");
//       localStorage.setItem("theme", "light");
//     }
//   }, [darkMode]);

//   const toggleDarkMode = () => setDarkMode((prev) => !prev);

//   return (
//     <nav className="h-16 border-b bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 sticky top-0 z-50">
//       {/* Branding Section */}
//       <div className="h-screen w-screen flex items-center justify-center bg-background text-foreground transition-colors">
//         <h1 className="text-4xl font-bold">Hello, World!</h1>
//       </div>
//       <div className="flex items-center gap-2.5">
//         <div className="bg-primary p-2 rounded-xl shadow-sm shadow-primary/20">
//           <ShieldCheck className="w-5 h-5 text-white" />
//         </div>
//         <div className="flex flex-col leading-none">
//           <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-white">
//             SentinelVault
//           </span>
//           {loggedIn && (
//             <span className="text-[10px] uppercase tracking-wider text-green-600 dark:text-green-400 font-bold">
//               Encrypted
//             </span>
//           )}
//         </div>
//       </div>

//       {/* Actions Section */}
//       <div className="flex items-center gap-3">
//         {loggedIn && (
//           <Badge
//             variant="outline"
//             className="hidden md:flex bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 gap-1.5 px-3 py-1"
//           >
//             <KeyRound className="w-3 h-3" />
//             Active Session
//           </Badge>
//         )}

//         {/* Theme Toggle Button */}
//         <Button
//           variant="ghost"
//           size="icon"
//           className="rounded-full w-10 h-10 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
//           onClick={toggleDarkMode}
//         >
//           <div className="relative h-5 w-5">
//             <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0 text-amber-500" />
//             <Moon className="absolute inset-0 h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100 text-blue-400" />
//           </div>
//           <span className="sr-only">Toggle theme</span>
//         </Button>

//         {loggedIn && (
//           <>
//             <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1" />
//             <Button
//               variant="ghost"
//               size="sm"
//               onClick={onLogout}
//               className="text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all"
//             >
//               <LogOut className="w-4 h-4 mr-2" />
//               <span className="font-medium">Lock Vault</span>
//             </Button>
//           </>
//         )}
//       </div>
//     </nav>
//   );
// }
import { Moon, Sun, ShieldCheck, LogOut, KeyRound } from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { useEffect, useState } from "react";

interface NavbarProps {
  loggedIn: boolean;
  onLogout: () => void;
}

export function Navbar({ loggedIn, onLogout }: NavbarProps) {
  const [darkMode, setDarkMode] = useState(true);

  // Apply dark mode on mount
  useEffect(() => {
    const saved = localStorage.getItem("theme");

    if (saved) {
      // Use stored value
      const isDark = saved === "dark";
      setDarkMode(isDark);

      if (isDark) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    } else {
      // Default: dark mode
      setDarkMode(true);
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    }
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  return (
    <nav className="h-16 border-b bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 sticky top-0 z-50 transition-colors duration-300">
      {/* Branding - Always Visible */}
      <div className="flex items-center gap-2.5">
        <div className="bg-primary p-2 rounded-xl shadow-sm shadow-primary/20">
          <ShieldCheck className="w-5 h-5 text-white" />
        </div>
        <div className="flex flex-col leading-none">
          <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-white">
            SentinelVault
          </span>
          {loggedIn && (
            <span className="text-[10px] uppercase tracking-wider text-green-600 dark:text-green-400 font-bold animate-pulse">
              Encrypted
            </span>
          )}
        </div>
      </div>

      {/* Actions Container */}
      <div className="flex items-center gap-2 md:gap-4">
        {/* Status Badge - Desktop Only */}
        {loggedIn && (
          <Badge
            variant="outline"
            className="hidden md:flex bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 gap-1.5 px-3 py-1"
          >
            <KeyRound className="w-3 h-3" />
            Active Session
          </Badge>
        )}

        {/* Theme Toggle - ALWAYS VISIBLE */}
        <Button
          variant="ghost"
          size="icon"
          className="relative w-10 h-10 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          onClick={toggleDarkMode}
        >
          <Sun
            className={`absolute inset-0 m-auto h-5 w-5 text-amber-500 transition-all duration-500 ${
              darkMode
                ? "scale-0 rotate-90 opacity-0"
                : "scale-100 rotate-0 opacity-100"
            }`}
          />
          <Moon
            className={`absolute inset-0 m-auto h-5 w-5 text-blue-400 transition-all duration-500 ${
              darkMode
                ? "scale-100 rotate-0 opacity-100"
                : "scale-0 -rotate-90 opacity-0"
            }`}
          />
          <span className="sr-only">Toggle theme</span>
        </Button>

        {/* Logout Section - Conditional */}
        {loggedIn && (
          <div className="flex items-center gap-2">
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:block" />
            <Button
              variant="ghost"
              size="sm"
              onClick={onLogout}
              className="text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all"
            >
              <LogOut className="w-4 h-4 sm:mr-2" />
              <span className="font-medium hidden sm:inline">Lock Vault</span>
            </Button>
          </div>
        )}
      </div>
    </nav>
  );
}
