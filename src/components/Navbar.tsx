import {useEffect,useState} from "react";
import {Link,useLocation} from "wouter";
import {
  Search,
  Bell,
  Menu,
  X,
  LogOut,
  Shield
} from "lucide-react";
import {getUser,clearUser,User} from "../lib/store";

export default function Navbar({
  onSearch
}:{
  onSearch?:(q:string)=>void
}){

  const[scrolled,setScrolled]=useState(false);
  const[menu,setMenu]=useState(false);
  const[open,setOpen]=useState(false);
  const[q,setQ]=useState("");
  const[user,setUserState]=useState<User|null>(null);

  const[,loc]=useLocation();

  useEffect(()=>{
    getUser().then(setUserState);

    const f=()=>{
      setScrolled(window.scrollY>40);
    };

    window.addEventListener("scroll",f);

    return()=>{
      window.removeEventListener("scroll",f);
    };
  },[]);

  const logout=async()=>{
    await clearUser();
    loc("/login");
  };

  const submit=(e:React.FormEvent)=>{
    e.preventDefault();

    if(onSearch){
      onSearch(q);
    }else{
      loc(`/home?search=${encodeURIComponent(q)}`);
    }
  };

  return(
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background:
          scrolled
            ?"rgba(0,0,0,.96)"
            :"linear-gradient(180deg,rgba(0,0,0,.85),rgba(0,0,0,.25),transparent)",
        borderBottom:
          scrolled
            ?"1px solid rgba(255,255,255,.08)"
            :"none"
      }}
    >

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10">

        <div className="h-16 md:h-[72px] flex items-center justify-between gap-4">

          {/* LOGO */}

          <Link href="/home" className="shrink-0">
            <span
              className="logo-glitch font-black tracking-tight text-2xl md:text-3xl"
              style={{color:"#E50914"}}
            >
              TransFlix<span className="text-white">NAM</span>
            </span>
          </Link>


          {/* DESKTOP NAVIGATION */}

          <div className="hidden lg:flex items-center gap-6 text-sm font-medium">

            <Link href="/home" className="hover:text-gray-300 transition">
              Home
            </Link>

            <Link
              href="/home?cat=jr_translated"
              className="hover:text-gray-300 transition"
            >
              JR Movies
            </Link>

            <Link
              href="/home?cat=animation"
              className="hover:text-gray-300 transition"
            >
              Animation
            </Link>

            <Link
              href="/home?cat=anime"
              className="hover:text-gray-300 transition"
            >
              Anime
            </Link>

            <Link
              href="/watchlist"
              className="hover:text-gray-300 transition"
            >
              Watchlist
            </Link>

            <Link
              href="/favorites"
              className="hover:text-gray-300 transition"
            >
              Favorites
            </Link>

          </div>


          {/* RIGHT SIDE */}

          <div className="flex items-center gap-3 ml-auto">

            {/* SEARCH */}

            {open?(
              <form
                onSubmit={submit}
                className="flex items-center"
              >

                <input
                  autoFocus
                  className="input-dark px-3 py-2 rounded-l-md w-[150px] sm:w-[200px] text-sm"
                  value={q}
                  onChange={e=>setQ(e.target.value)}
                  placeholder="Search..."
                />

                <button
                  type="submit"
                  className="btn-red px-3 py-2 text-sm"
                >
                  Go
                </button>

                <button
                  type="button"
                  className="ml-2 text-gray-300 hover:text-white"
                  onClick={()=>{
                    setOpen(false);
                    setQ("");
                  }}
                >
                  <X size={18}/>
                </button>

              </form>
            ):(
              <button
                onClick={()=>setOpen(true)}
                className="p-1.5 hover:text-gray-300 transition"
                aria-label="Search"
              >
                <Search size={20}/>
              </button>
            )}


            {/* NOTIFICATION */}

            <button
              className="hidden sm:block p-1.5 hover:text-gray-300 transition"
              aria-label="Notifications"
            >
              <Bell size={20}/>
            </button>


            {/* USER */}

            {user?(
              <>

                <div className="hidden md:flex items-center gap-2 text-sm">

                  <span className="avatar">
                    {user.username[0].toUpperCase()}
                  </span>

                  <span className="max-w-[120px] truncate">
                    {user.username}
                  </span>

                </div>


                {user.role==="admin"&&(
                  <Link href="/admin">

                    <span className="admin-pill flex items-center gap-1 cursor-pointer">
                      <Shield size={12}/>
                      <span className="hidden sm:inline">
                        Admin
                      </span>
                    </span>

                  </Link>
                )}


                <button
                  onClick={logout}
                  className="hidden sm:block p-1.5 hover:text-red-400 transition"
                  aria-label="Log out"
                >
                  <LogOut size={18}/>
                </button>

              </>
            ):(
              <Link href="/login">

                <span className="btn-red px-4 sm:px-5 py-2 rounded-md text-sm font-semibold whitespace-nowrap">
                  Sign In
                </span>

              </Link>
            )}


            {/* MOBILE MENU */}

            <button
              className="lg:hidden p-1"
              onClick={()=>setMenu(!menu)}
              aria-label="Menu"
            >
              {menu
                ?<X size={23}/>
                :<Menu size={23}/>
              }
            </button>

          </div>

        </div>

      </div>


      {/* MOBILE MENU */}

      {menu&&(
        <div className="lg:hidden glass border-t border-white/10">

          <div className="max-w-[1600px] mx-auto px-5 py-5 flex flex-col gap-4">

            <Link
              href="/home"
              onClick={()=>setMenu(false)}
            >
              Home
            </Link>

            <Link
              href="/home?cat=jr_translated"
              onClick={()=>setMenu(false)}
            >
              JR Movies
            </Link>

            <Link
              href="/home?cat=animation"
              onClick={()=>setMenu(false)}
            >
              Animation
            </Link>

            <Link
              href="/home?cat=anime"
              onClick={()=>setMenu(false)}
            >
              Anime
            </Link>

            <Link
              href="/watchlist"
              onClick={()=>setMenu(false)}
            >
              Watchlist
            </Link>

            <Link
              href="/favorites"
              onClick={()=>setMenu(false)}
            >
              Favorites
            </Link>

            {user?.role==="admin"&&(
              <Link
                href="/admin"
                onClick={()=>setMenu(false)}
              >
                <span className="flex items-center gap-2">
                  <Shield size={16}/>
                  Admin Dashboard
                </span>
              </Link>
            )}

            {user&&(
              <button
                onClick={logout}
                className="text-left flex items-center gap-2 text-gray-300"
              >
                <LogOut size={16}/>
                Sign Out
              </button>
            )}

          </div>

        </div>
      )}

    </nav>
  );
}
