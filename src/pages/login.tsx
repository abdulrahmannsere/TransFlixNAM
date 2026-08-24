import {useState} from "react";
import {useLocation} from "wouter";
import {Eye,EyeOff} from "lucide-react";
import {setUser} from "../lib/store";

export default function LoginPage(){
  const[,loc]=useLocation();
  const[tab,setTab]=useState<"login"|"register">("login");
  const[username,setUsername]=useState("");
  const[email,setEmail]=useState("");
  const[password,setPassword]=useState("");
  const[show,setShow]=useState(false);
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");

  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();
    setLoading(true);
    setError("");

    try{
      const r=await fetch(
        tab==="login"?"/api/auth/login":"/api/auth/register",
        {
          method:"POST",
          headers:{"Content-Type":"application/json"},
          credentials:"include",
          body:JSON.stringify(
            tab==="login"
              ?{username,password}
              :{username,email,password}
          )
        }
      );

      const d=await r.json();

      if(!r.ok)throw Error(d.error||"Request failed");

      setUser(d.user);
      loc("/home");
    }catch(e:any){
      setError(e.message);
    }finally{
      setLoading(false);
    }
  };

  return(
    <main className="relative min-h-[100dvh] w-full overflow-x-hidden bg-black text-white flex flex-col">

      {/* Full responsive background */}
      <div
        className="fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%,rgba(229,9,20,.18),transparent 42%),linear-gradient(180deg,#080808 0%,#000 100%)"
        }}
      />

      {/* Soft cinematic glow */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center,transparent 20%,rgba(0,0,0,.65) 100%)"
        }}
      />

      {/* Logo */}
      <header className="relative z-10 flex justify-center pt-[clamp(24px,6vh,60px)] px-5">
        <span
          className="logo-glitch font-black tracking-tight text-[clamp(28px,5vw,46px)]"
          style={{color:"#E50914"}}
        >
          TransFlix<span className="text-white">NAM</span>
        </span>
      </header>

      {/* Center area */}
      <section className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-10">

        <div className="w-full max-w-[420px]">

          <div className="glass rounded-xl sm:rounded-2xl p-5 sm:p-8 md:p-9 border border-white/10 shadow-2xl">

            <h1 className="text-[clamp(24px,6vw,32px)] font-bold mb-2">
              {tab==="login"?"Sign In":"Create Account"}
            </h1>

            <p className="text-gray-400 text-sm sm:text-base mb-6">
              {tab==="login"
                ?"Sign in to continue watching."
                :"Create your TransFlixNAM account."}
            </p>

            {/* Login / Register switch */}
            <div className="tabs mb-6">
              <button
                type="button"
                className={tab==="login"?"active":""}
                onClick={()=>setTab("login")}
              >
                Sign In
              </button>

              <button
                type="button"
                className={tab==="register"?"active":""}
                onClick={()=>setTab("register")}
              >
                Register
              </button>
            </div>

            <form
              onSubmit={submit}
              className="flex flex-col gap-4"
            >

              <input
                className="input-dark w-full px-4 py-3 sm:py-3.5 rounded-lg text-sm sm:text-base"
                placeholder="Username"
                value={username}
                onChange={e=>setUsername(e.target.value)}
                required
              />

              {tab==="register"&&(
                <input
                  type="email"
                  className="input-dark w-full px-4 py-3 sm:py-3.5 rounded-lg text-sm sm:text-base"
                  placeholder="Email"
                  value={email}
                  onChange={e=>setEmail(e.target.value)}
                  required
                />
              )}

              <div className="relative">
                <input
                  type={show?"text":"password"}
                  className="input-dark w-full px-4 py-3 sm:py-3.5 pr-12 rounded-lg text-sm sm:text-base"
                  placeholder="Password"
                  value={password}
                  onChange={e=>setPassword(e.target.value)}
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  onClick={()=>setShow(!show)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                  aria-label={show?"Hide password":"Show password"}
                >
                  {show?<EyeOff size={18}/>:<Eye size={18}/>}
                </button>
              </div>

              {error&&(
                <div className="error text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-red w-full py-3 sm:py-3.5 rounded-lg font-semibold text-sm sm:text-base mt-1"
              >
                {loading
                  ?"Please wait..."
                  :tab==="login"
                    ?"Sign In"
                    :"Create Account"}
              </button>

            </form>

            <p className="text-center text-gray-500 text-xs sm:text-sm mt-6">
              Translated. Animated. Unlimited.
            </p>

          </div>

        </div>

      </section>

      {/* Responsive footer */}
      <footer className="relative z-10 text-center text-gray-600 text-[11px] sm:text-xs py-4 sm:py-6 px-4">
        © NAM · TransFlixNAM
      </footer>

    </main>
  );
}
