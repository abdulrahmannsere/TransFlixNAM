import {useEffect,useRef,useState} from "react";
import {useLocation,useRoute} from "wouter";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Download
} from "lucide-react";
import Navbar from "../components/Navbar";

interface Episode{
  id:number;
  seasonId:number;
  episodeNumber:number;
  title:string;
  description?:string;
  duration?:number;
  videoUrl?:string;
}

interface Season{
  id:number;
  seasonNumber:number;
  title:string;
}

interface Series{
  id:number;
  title:string;
  description?:string;
  poster?:string;
}

export default function WatchSeriesPage(){
  const[,loc]=useLocation();
  const[,params]=useRoute("/watch-series/:id");

  const[series,setSeries]=useState<Series|null>(null);
  const[seasons,setSeasons]=useState<Season[]>([]);
  const[episodes,setEpisodes]=useState<Episode[]>([]);
  const[episode,setEpisode]=useState<Episode|null>(null);

  const[loading,setLoading]=useState(true);
  const[error,setError]=useState("");

  const[playing,setPlaying]=useState(false);
  const[muted,setMuted]=useState(false);
  const[volume,setVolume]=useState(1);
  const[progress,setProgress]=useState(0);
  const[duration,setDuration]=useState(0);
  const[fullscreen,setFullscreen]=useState(false);
  const[showDownloads,setShowDownloads]=useState(false);

  const videoRef=useRef<HTMLVideoElement>(null);
  const playerRef=useRef<HTMLDivElement>(null);

  useEffect(()=>{
    const load=async()=>{
      setLoading(true);
      setError("");

      try{
        const episodeId=Number(params?.id);

        if(!Number.isInteger(episodeId)||episodeId<=0){
          throw new Error("Invalid episode.");
        }

        const er=await fetch(`/api/episode/${episodeId}`);

        if(!er.ok){
          throw new Error("Episode not found.");
        }

        const ed=await er.json();

        setEpisode(ed.episode);
        setSeries(ed.series);
        setSeasons(ed.seasons||[]);
        setEpisodes(ed.episodes||[]);
      }catch(e:any){
        setError(e.message||"Failed to load episode.");
      }finally{
        setLoading(false);
      }
    };

    load();
  },[params?.id]);

  useEffect(()=>{
    const onFullscreen=()=>{
      setFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange",onFullscreen);

    return()=>{
      document.removeEventListener("fullscreenchange",onFullscreen);
    };
  },[]);

  const togglePlay=async()=>{
    const video=videoRef.current;
    if(!video)return;

    try{
      if(video.paused){
        await video.play();
      }else{
        video.pause();
      }
    }catch{
      setError("The video could not be started.");
    }
  };

  const seek=(seconds:number)=>{
    const video=videoRef.current;
    if(!video)return;

    const next=Math.max(
      0,
      Math.min(
        Number.isFinite(video.duration)?video.duration:0,
        video.currentTime+seconds
      )
    );

    video.currentTime=next;
    setProgress(next);
  };

  const toggleMute=()=>{
    const video=videoRef.current;
    if(!video)return;

    const next=!video.muted;

    video.muted=next;
    setMuted(next);
  };

  const changeVolume=(value:number)=>{
    const video=videoRef.current;
    if(!video)return;

    video.volume=value;
    video.muted=value===0;

    setVolume(value);
    setMuted(value===0);
  };

  const toggleFullscreen=async()=>{
    const player=playerRef.current;
    if(!player)return;

    try{
      if(!document.fullscreenElement){
        await player.requestFullscreen();
      }else{
        await document.exitFullscreen();
      }
    }catch{
      setError("Fullscreen is not available on this browser.");
    }
  };

  const downloadEpisode=(quality:string)=>{
    if(!episode)return;

    /*
      At the moment the uploaded episode is a single source file.
      We only enable the quality that actually exists instead of
      pretending that one 720p file is a real 360p/480p/1080p file.
    */

    if(quality!=="720p"){
      return;
    }

    const a=document.createElement("a");
    a.href=`/episode-media/${episode.id}`;
    a.download=`${series?.title||"Episode"} - S${seasons.find(s=>s.id===episode.seasonId)?.seasonNumber||1}E${episode.episodeNumber} - ${quality}.mp4`;
    document.body.appendChild(a);
    a.click();
    a.remove();

    setShowDownloads(false);
  };

  if(loading){
    return(
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="spinner"/>
      </div>
    );
  }

  if(error||!episode||!series){
    return(
      <div className="min-h-screen bg-black text-white">
        <Navbar onSearch={()=>{}}/>

        <main className="pt-32 text-center px-4">
          <h1 className="text-2xl font-bold">
            {error||"Episode not found."}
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

  const currentIndex=episodes.findIndex(e=>e.id===episode.id);

  const previous=
    currentIndex>0
      ?episodes[currentIndex-1]
      :null;

  const next=
    currentIndex>=0&&currentIndex<episodes.length-1
      ?episodes[currentIndex+1]
      :null;

  const seasonNumber=
    seasons.find(s=>s.id===episode.seasonId)?.seasonNumber||1;

  return(
    <div className="min-h-screen bg-black text-white">
      <Navbar onSearch={()=>{}}/>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">

        <button
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6"
          onClick={()=>loc(`/series/${series.id}`)}
        >
          <ArrowLeft size={18}/>
          Back to {series.title}
        </button>

        <div
          ref={playerRef}
          className="series-video-player"
        >

          <video
            ref={videoRef}
            className="series-video"
            playsInline
            preload="metadata"
            controls={false}
            src={`/episode-media/${episode.id}`}
            onPlay={()=>{
              setPlaying(true);
              setError("");
            }}
            onPause={()=>{
              setPlaying(false);
            }}
            onTimeUpdate={(e)=>{
              setProgress(e.currentTarget.currentTime);
            }}
            onLoadedMetadata={(e)=>{
              const video=e.currentTarget;

              setDuration(
                Number.isFinite(video.duration)
                  ?video.duration
                  :0
              );

              video.volume=volume;
            }}
            onError={()=>{
              setError("This episode could not be played.");
            }}
          />

          {!playing&&(
            <button
              className="series-center-play"
              onClick={togglePlay}
              aria-label="Play"
            >
              <Play size={32} fill="white"/>
            </button>
          )}

          <div className="series-video-controls">

            <input
              type="range"
              className="series-progress"
              min="0"
              max={duration||1}
              step="0.1"
              value={Math.min(progress,duration||1)}
              onChange={(e)=>{
                const value=Number(e.target.value);

                if(videoRef.current){
                  videoRef.current.currentTime=value;
                }

                setProgress(value);
              }}
            />

            <div className="series-controls-row">

              <button
                className="series-control"
                onClick={()=>seek(-10)}
                title="Back 10 seconds"
              >
                <RotateCcw size={19}/>
                <span className="series-seek-number">10</span>
              </button>

              <button
                className="series-control"
                onClick={togglePlay}
                title={playing?"Pause":"Play"}
              >
                {playing
                  ?<Pause size={21}/>
                  :<Play size={21} fill="white"/>
                }
              </button>

              <button
                className="series-control"
                onClick={()=>seek(10)}
                title="Forward 10 seconds"
              >
                <RotateCw size={19}/>
                <span className="series-seek-number">10</span>
              </button>

              <button
                className="series-control"
                onClick={toggleMute}
                title={muted?"Unmute":"Mute"}
              >
                {muted
                  ?<VolumeX size={20}/>
                  :<Volume2 size={20}/>
                }
              </button>

              <input
                className="series-volume"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={muted?0:volume}
                onChange={(e)=>changeVolume(Number(e.target.value))}
              />

              <span className="series-time">
                {formatTime(progress)} / {formatTime(duration)}
              </span>

              <span className="series-control-spacer"/>

              <div className="series-download-wrap">

                <button
                  className="series-control"
                  onClick={()=>setShowDownloads(!showDownloads)}
                  title="Download"
                >
                  <Download size={20}/>
                </button>

                {showDownloads&&(
                  <div className="series-download-menu">

                    <div className="series-download-title">
                      Download quality
                    </div>

                    {["360p","480p","720p","1080p"].map(q=>(
                      <button
                        key={q}
                        className={`series-download-option ${
                          q==="720p"?"available":"unavailable"
                        }`}
                        disabled={q!=="720p"}
                        onClick={()=>downloadEpisode(q)}
                      >
                        <span>{q}</span>

                        <small>
                          {q==="720p"
                            ?"Available"
                            :"Not available"
                          }
                        </small>
                      </button>
                    ))}

                  </div>
                )}

              </div>

              <button
                className="series-control"
                onClick={toggleFullscreen}
                title={fullscreen?"Exit fullscreen":"Fullscreen"}
              >
                {fullscreen
                  ?<Minimize size={20}/>
                  :<Maximize size={20}/>
                }
              </button>

            </div>
          </div>

        </div>

        <div className="mt-6">

          <div className="text-sm text-gray-500">
            Season {seasonNumber}
            {" · "}
            Episode {episode.episodeNumber}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold mt-2">
            {episode.title}
          </h1>

          {episode.description&&(
            <p className="text-gray-400 leading-7 mt-4 max-w-3xl">
              {episode.description}
            </p>
          )}

          <div className="flex flex-wrap gap-3 mt-6">

            <button
              disabled={!previous}
              onClick={()=>{
                if(previous){
                  loc(`/watch-series/${previous.id}`);
                }
              }}
              className="watch-series-navigation glass px-5 py-3 rounded-lg disabled:opacity-40"
            >
              <ChevronLeft
                size={18}
                className="inline mr-1"
              />
              Previous
            </button>

            <button
              disabled={!next}
              onClick={()=>{
                if(next){
                  loc(`/watch-series/${next.id}`);
                }
              }}
              className="watch-series-navigation glass px-5 py-3 rounded-lg disabled:opacity-40"
            >
              Next
              <ChevronRight
                size={18}
                className="inline ml-1"
              />
            </button>

          </div>

        </div>

      </main>
    </div>
  );
}

function formatTime(seconds:number){
  if(!Number.isFinite(seconds)||seconds<0){
    return "0:00";
  }

  const total=Math.floor(seconds);
  const minutes=Math.floor(total/60);
  const secondsPart=total%60;

  return `${minutes}:${secondsPart
    .toString()
    .padStart(2,"0")}`;
}
