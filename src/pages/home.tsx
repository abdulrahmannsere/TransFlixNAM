import {useEffect,useState} from "react";
import {useLocation} from "wouter";
import {Search,Play,Info,Star,Clock,Home,Film,Heart,Bookmark,Download} from "lucide-react";
import Navbar from "../components/Navbar";
import MovieRow from "../components/MovieRow";
import SeriesRow from "../components/SeriesRow";
import {getUser} from "../lib/store";
import {Movie} from "../components/MovieCard";

export default function HomePage(){
  const[location,loc]=useLocation();
  const[movies,setMovies]=useState<Movie[]>([]);
  const[series,setSeries]=useState<any[]>([]);
  const[history,setHistory]=useState<Movie[]>([]);
  const[loading,setLoading]=useState(true);
  const[search,setSearch]=useState("");

  useEffect(()=>{
    getUser().then(u=>{
      if(!u){
        loc("/login");
        return;
      }
      load();
    });
  },[]);

  const load=async()=>{
    try{
      const moviesResponse=await fetch("/api/movies");

      if(!moviesResponse.ok){
        throw new Error("Failed to load movies");
      }

      const moviesData=await moviesResponse.json();
      setMovies(moviesData.movies||[]);

      try{
        const seriesResponse=await fetch("/api/series");

        if(seriesResponse.ok){
          const seriesData=await seriesResponse.json();
          setSeries(seriesData.series||[]);
        }else{
          setSeries([]);
        }
      }catch{
        setSeries([]);
      }

      // History is optional and must never prevent movies from loading.
      try{
        const historyResponse=await fetch("/api/history",{credentials:"include"});

        if(historyResponse.ok){
          const historyData=await historyResponse.json();

          setHistory(
            (historyData.history||[])
              .map((item:any)=>item.movie)
              .filter(Boolean)
          );
        }else{
          setHistory([]);
        }
      }catch{
        setHistory([]);
      }
    }catch(e){
      console.error("Failed to load movies:",e);
      setMovies([]);
      setHistory([]);
    }finally{
      setLoading(false);
    }
  };

  const addToWatchlist=async(movieId:number)=>{
    const r=await fetch("/api/watchlist",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      credentials:"include",
      body:JSON.stringify({movieId})
    });

    if(r.ok){
      alert("Added to Watchlist.");
    }else if(r.status===401){
      loc("/login");
    }else{
      alert("Could not add to Watchlist.");
    }
  };

  const addToFavorites=async(movieId:number)=>{
    const r=await fetch("/api/favorites",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      credentials:"include",
      body:JSON.stringify({movieId})
    });

    if(r.ok){
      alert("Added to Favorites.");
    }else if(r.status===401){
      loc("/login");
    }else{
      alert("Could not add to Favorites.");
    }
  };

  if(loading){
    return(
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="spinner"/>
      </div>
    );
  }

  const params=new URLSearchParams(location.split("?")[1]||"");
  const category=params.get("cat");

  const q=search.trim().toLowerCase();

  const categoryMovies=category
    ?movies.filter(m=>m.category===category)
    :movies;

  const filtered=q
    ?categoryMovies.filter(m=>
        m.title.toLowerCase().includes(q)||
        (m.genre||"").toLowerCase().includes(q)||
        (m.description||"").toLowerCase().includes(q)
      )
    :categoryMovies;

  const recent=[...filtered].sort(
    (a,b)=>(b.id||0)-(a.id||0)
  );

  const rated=[...filtered]
    .filter(m=>m.rating)
    .sort((a,b)=>(b.rating||0)-(a.rating||0));

  const jr=filtered.filter(
    m=>m.category==="jr_translated"
  );

  const animation=filtered.filter(
    m=>m.category==="animation"
  );

  const anime=filtered.filter(
    m=>m.category==="anime"
  );

  const featured=filtered.filter(
    m=>m.featured
  );

  const other=filtered.filter(
    m=>m.category!=="jr_translated" &&
    m.category!=="animation" &&
    m.category!=="anime"
  );

  return(
    <div className="min-h-screen bg-black text-white">

      <Navbar onSearch={setSearch}/>

      <div className="home-quick-nav">
        <div className="home-quick-nav-inner">

          <button
            className="home-quick-item active"
            onClick={()=>loc("/home")}
          >
            <Home size={16}/>
            <span>Home</span>
          </button>

          <button
            className="home-quick-item"
            onClick={()=>loc("/home?cat=jr_translated")}
          >
            <Film size={16}/>
            <span>JR Movies</span>
          </button>

          <button
            className="home-quick-item"
            onClick={()=>loc("/home?cat=animation")}
          >
            <Film size={16}/>
            <span>Animation</span>
          </button>

          <button
            className="home-quick-item"
            onClick={()=>loc("/watchlist")}
          >
            <Bookmark size={16}/>
            <span>Watchlist</span>
          </button>

          <button
            className="home-quick-item"
            onClick={()=>loc("/favorites")}
          >
            <Heart size={16}/>
            <span>Favorites</span>
          </button>

          <button
            className="home-quick-item disabled"
            title="Downloads coming soon"
            disabled
          >
            <Download size={16}/>
            <span>Downloads</span>
          </button>

        </div>
      </div>

      <main className="catalogue-page max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-8 pt-20 pb-16">

        {/* SEARCH RESULT HEADER */}

        {q&&(
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-2">
              <Search size={18}/>
              <h1 className="text-xl font-bold">
                Search results
              </h1>
            </div>

            <p className="text-sm text-gray-500">
              {filtered.length} movie{filtered.length===1?"":"s"} found
            </p>
          </div>
        )}

        {/* FEATURED */}

        {!q&&featured.length>0&&(
          <MovieRow
            title="Featured"
            movies={featured}
            onAddWatchlist={addToWatchlist}
            onFavorite={addToFavorites}
          />
        )}

        {/* CONTINUE WATCHING */}

        {!q&&history.length>0&&(
          <MovieRow
            title="Continue Watching"
            movies={history}
            onAddWatchlist={addToWatchlist}
            onFavorite={addToFavorites}
          />
        )}

        {/* SERIES */}

        {!q&&series.length>0&&(
          <SeriesRow
            title="Series"
            series={series}
          />
        )}

        {/* LATEST */}

        <MovieRow
          title="Latest Movies"
          movies={recent}
          onAddWatchlist={addToWatchlist}
          onFavorite={addToFavorites}
        />

        {/* TOP RATED */}

        {!q&&rated.length>0&&(
          <MovieRow
            title="Top Rated"
            movies={rated}
            onAddWatchlist={addToWatchlist}
            onFavorite={addToFavorites}
          />
        )}

        {/* JR */}

        {jr.length>0&&(
          <MovieRow
            title="JR Translated"
            badge="JR"
            movies={jr}
            onAddWatchlist={addToWatchlist}
            onFavorite={addToFavorites}
          />
        )}

        {/* ANIMATION */}

        {animation.length>0&&(
          <MovieRow
            title="Animation"
            badge="ANIME"
            movies={animation}
            onAddWatchlist={addToWatchlist}
            onFavorite={addToFavorites}
          />
        )}

        {/* ANIME */}

        {anime.length>0&&(
          <MovieRow
            title="Anime"
            badge="ANIME"
            movies={anime}
            onAddWatchlist={addToWatchlist}
            onFavorite={addToFavorites}
          />
        )}

        {/* OTHER CATEGORIES */}

        {other.length>0&&(
          <MovieRow
            title="More Movies"
            movies={other}
            onAddWatchlist={addToWatchlist}
            onFavorite={addToFavorites}
          />
        )}

        {/* EMPTY SEARCH */}

        {q&&filtered.length===0&&(
          <div className="py-24 text-center">
            <Search
              size={42}
              className="mx-auto mb-4 text-gray-600"
            />

            <h2 className="text-lg font-semibold">
              No movies found
            </h2>

            <p className="text-sm text-gray-500 mt-2">
              Try another movie title or genre.
            </p>
          </div>
        )}

      </main>
    </div>
  );
}
