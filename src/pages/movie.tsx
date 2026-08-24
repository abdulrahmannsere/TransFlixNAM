import {useEffect,useState} from "react";
import {useParams,useLocation} from "wouter";
import {ArrowLeft,Heart,Play,Plus} from "lucide-react";
import Navbar from "../components/Navbar";

export default function MoviePage(){
  const{id}=useParams<{id:string}>();
  const[,loc]=useLocation();
  const[movie,setMovie]=useState<any>(null);
  const[inWatchlist,setInWatchlist]=useState(false);
  const[inFavorites,setInFavorites]=useState(false);

  useEffect(()=>{
    fetch(`/api/movies/${id}`)
      .then(r=>r.json())
      .then(d=>setMovie(d.movie));
  },[id]);

  useEffect(()=>{
    if(!movie?.id)return;

    fetch("/api/watchlist",{credentials:"include"})
      .then(async r=>{
        if(!r.ok)return;
        const d=await r.json();
        setInWatchlist(
          (d.watchlist||[]).some((x:any)=>x.movie?.id===movie.id)
        );
      })
      .catch(()=>{});
  },[movie?.id]);

  useEffect(()=>{
    if(!movie?.id)return;

    fetch("/api/favorites",{credentials:"include"})
      .then(async r=>{
        if(!r.ok)return;
        const d=await r.json();
        const favorites=d.favorites||[];
        setInFavorites(
          favorites.some((x:any)=>x.movie?.id===movie.id || x.movieId===movie.id)
        );
      })
      .catch(()=>{});
  },[movie?.id]);

  if(!movie){
    return(
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="spinner"/>
      </div>
    );
  }

  const addWatchlist=async()=>{
    try{
      if(inWatchlist){
        const r=await fetch(`/api/watchlist/${movie.id}`,{
          method:"DELETE",
          credentials:"include"
        });

        if(!r.ok){
          alert("Could not remove from Watchlist.");
          return;
        }

        setInWatchlist(false);
        alert("Removed from Watchlist.");
      }else{
        const r=await fetch("/api/watchlist",{
          method:"POST",
          headers:{"Content-Type":"application/json"},
          credentials:"include",
          body:JSON.stringify({movieId:movie.id})
        });

        const data=await r.json().catch(()=>({}));

        if(!r.ok){
          if(r.status===401){
            alert("Please log in first.");
          }else{
            alert(data.error || "Could not add to Watchlist.");
          }
          return;
        }

        setInWatchlist(true);
        alert("Added to Watchlist.");
      }
    }catch{
      alert("Could not connect to the server.");
    }
  };

  const favorite=async()=>{
    try{
      if(inFavorites){
        const r=await fetch(`/api/favorites/${movie.id}`,{
          method:"DELETE",
          credentials:"include"
        });

        if(!r.ok){
          alert("Could not remove from Favorites.");
          return;
        }

        setInFavorites(false);
        alert("Removed from Favorites.");
      }else{
        const r=await fetch("/api/favorites",{
          method:"POST",
          headers:{"Content-Type":"application/json"},
          credentials:"include",
          body:JSON.stringify({movieId:movie.id})
        });

        const data=await r.json().catch(()=>({}));

        if(!r.ok){
          if(r.status===401){
            alert("Please log in first.");
          }else{
            alert(data.error || "Could not add to Favorites.");
          }
          return;
        }

        setInFavorites(true);
        alert("Added to Favorites.");
      }
    }catch{
      alert("Could not connect to the server.");
    }
  };

  return(
    <div className="min-h-screen bg-black text-white">

      <Navbar/>

      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 pt-20 pb-12">

        <button
          onClick={()=>loc("/home")}
          className="mb-6 flex items-center gap-2 text-gray-300 hover:text-white"
        >
          <ArrowLeft size={18}/>
          Back
        </button>

        <section className="movie-details">

          {/* POSTER */}

          <div className="movie-details-poster">
            <img
              src={movie.poster}
              alt={movie.title}
              onError={e=>{
                (e.currentTarget as HTMLImageElement).style.display="none";
              }}
            />
          </div>

          {/* INFORMATION */}

          <div className="movie-details-info">

            <span className="section-badge">
              {movie.category==="jr_translated"
                ?"JR Translated"
                :"Animation"}
            </span>

            <h1 className="movie-details-title">
              {movie.title}
            </h1>

            <div className="movie-details-meta">
              {movie.releaseYear&&(
                <span>{movie.releaseYear}</span>
              )}

              {movie.genre&&(
                <span>{movie.genre}</span>
              )}

              {movie.rating>0&&(
                <span className="movie-rating">
                  ★ {movie.rating}
                </span>
              )}
            </div>

            <p className="movie-details-description">
              {movie.description}
            </p>

            {/* MAIN ACTIONS */}

            <div className="movie-details-actions">

              <button
                className="btn-red movie-watch-button"
                onClick={()=>loc(`/watch/${movie.id}`)}
              >
                <Play size={20} fill="white"/>
                Watch
              </button>

              <button
                className="glass movie-action-button"
                onClick={addWatchlist}
              >
                <Plus size={19}/>
                {inWatchlist ? "Remove from Watchlist" : "Watchlist"}
              </button>

              <button
                className="glass movie-action-button"
                onClick={favorite}
              >
                <Heart size={19}/>
                {inFavorites ? "Remove from Favorites" : "Favorite"}
              </button>

            </div>

          </div>

        </section>

      </main>

    </div>
  );
}
