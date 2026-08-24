import {useEffect,useState} from "react";
import {useLocation,useRoute} from "wouter";
import {ArrowLeft,Play} from "lucide-react";
import Navbar from "../components/Navbar";

interface SeriesData{
  id:number;
  title:string;
  description?:string;
  category?:string;
  poster?:string;
  releaseYear?:number;
  featured?:number;
}

interface Season{
  id:number;
  seasonNumber:number;
  title:string;
}

interface Episode{
  id:number;
  seasonId:number;
  episodeNumber:number;
  title:string;
  description?:string;
  duration?:number;
  videoUrl?:string;
}

export default function SeriesPage(){
  const[,loc]=useLocation();
  const[,params]=useRoute("/series/:id");

  const[series,setSeries]=useState<SeriesData|null>(null);
  const[seasons,setSeasons]=useState<Season[]>([]);
  const[episodes,setEpisodes]=useState<Episode[]>([]);
  const[loading,setLoading]=useState(true);
  const[error,setError]=useState("");

  useEffect(()=>{
    const load=async()=>{
      try{
        const id=Number(params?.id);

        if(!Number.isInteger(id)||id<=0){
          setError("Invalid series.");
          return;
        }

        const r=await fetch(`/api/series/${id}`);

        if(!r.ok){
          setError("Series not found.");
          return;
        }

        const d=await r.json();

        setSeries(d.series||null);
        setSeasons(d.seasons||[]);
        setEpisodes(d.episodes||[]);
      }catch{
        setError("Failed to load series.");
      }finally{
        setLoading(false);
      }
    };

    load();
  },[params?.id]);

  if(loading){
    return(
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="spinner"/>
      </div>
    );
  }

  if(error||!series){
    return(
      <div className="min-h-screen bg-black text-white">
        <Navbar onSearch={()=>{}}/>
        <main className="pt-32 text-center px-4">
          <h1 className="text-2xl font-bold">
            {error||"Series not found."}
          </h1>

          <button
            className="btn-red px-5 py-3 rounded-lg mt-6"
            onClick={()=>loc("/home")}
          >
            Back to Home
          </button>
        </main>
      </div>
    );
  }

  return(
    <div className="min-h-screen bg-black text-white">
      <Navbar onSearch={()=>{}}/>

      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">

        <button
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-8"
          onClick={()=>loc("/home")}
        >
          <ArrowLeft size={18}/>
          Back to Home
        </button>

        <section className="grid md:grid-cols-[260px_1fr] gap-8">

          <div className="series-poster-box shadow-2xl">
            <img
              src={series.poster||"/fallback-poster.jpg"}
              alt={series.title}
            />
          </div>

          <div>
            {series.category&&(
              <span className="section-badge">
                {series.category}
              </span>
            )}

            <h1 className="text-4xl sm:text-5xl font-black mt-3">
              {series.title}
            </h1>

            <div className="flex flex-wrap gap-4 text-sm text-gray-400 mt-4">
              {series.releaseYear&&(
                <span>{series.releaseYear}</span>
              )}

              {seasons.length>0&&(
                <span>
                  {seasons.length}{" "}
                  {seasons.length===1?"Season":"Seasons"}
                </span>
              )}

              {episodes.length>0&&(
                <span>
                  {episodes.length}{" "}
                  {episodes.length===1?"Episode":"Episodes"}
                </span>
              )}
            </div>

            {series.description&&(
              <p className="text-gray-300 leading-7 mt-6 max-w-3xl">
                {series.description}
              </p>
            )}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-bold mb-6">
            Episodes
          </h2>

          {seasons.length===0&&(
            <div className="glass rounded-xl p-6 text-gray-400">
              No seasons have been added yet.
            </div>
          )}

          <div className="space-y-8">
            {seasons.map(season=>{
              const seasonEpisodes=episodes.filter(
                episode=>episode.seasonId===season.id
              );

              return(
                <div key={season.id}>
                  <h3 className="text-lg font-bold mb-3">
                    Season {season.seasonNumber}
                    {season.title&&` — ${season.title}`}
                  </h3>

                  {seasonEpisodes.length===0?(
                    <p className="text-sm text-gray-500">
                      No episodes yet.
                    </p>
                  ):(
                    <div className="space-y-2">
                      {seasonEpisodes.map(episode=>(
                        <button
                          key={episode.id}
                          className="glass w-full text-left rounded-lg p-4 flex items-center gap-4 hover:bg-white/10"
                          onClick={()=>{
                            if(episode.videoUrl){
                              loc(`/watch-series/${episode.id}`);
                            }
                          }}
                          disabled={!episode.videoUrl}
                        >
                          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                            <Play size={16} fill="currentColor"/>
                          </div>

                          <div className="min-w-0">
                            <div className="series-episode-title font-semibold truncate text-white">
                              Episode {episode.episodeNumber}: {episode.title}
                            </div>

                            {episode.description&&(
                              <p className="series-episode-description text-sm text-gray-400 truncate mt-1">
                                {episode.description}
                              </p>
                            )}
                          </div>

                          {episode.duration&&(
                            <span className="ml-auto text-xs text-gray-500 shrink-0">
                              {episode.duration}m
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

      </main>
    </div>
  );
}
