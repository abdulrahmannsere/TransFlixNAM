import { useEffect, useRef, useState } from "react";
import { useParams, useLocation } from "wouter";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ArrowLeft,
  Download,
  RotateCcw,
  RotateCw,
  Settings,
  Captions
} from "lucide-react";

export default function WatchPage() {
  const { id } = useParams<{ id: string }>();
  const [, loc] = useLocation();

  const [movie, setMovie] = useState<any>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [captions, setCaptions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [error, setError] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const lastTap = useRef(0);
  const lastSavedProgress = useRef(0);

  const saveProgress = async (value: number) => {
    if (!movie || value < 1) return;

    try {
      await fetch("/api/history", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        credentials: "include",
        body: JSON.stringify({
          movieId: movie.id,
          progress: Math.floor(value)
        })
      });
    } catch {}
  };

  useEffect(() => {
    fetch(`/api/movies/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Movie request failed");
        return r.json();
      })
      .then((data) => {
        setMovie(data.movie);
        setError("");
      })
      .catch(() => {
        setError("Unable to load this movie.");
      });
  }, [id]);

  const videoUrl = movie?.videoUrl
    ? `/media/${movie.id}`
    : "";

  const togglePlay = async () => {
    const video = videoRef.current;
    if (!video) return;

    try {
      if (video.paused) {
        await video.play();
      } else {
        video.pause();
      }
    } catch {
      setError("The video could not be started.");
    }
  };

  const seek = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = Math.max(
      0,
      Math.min(video.duration || 0, video.currentTime + seconds)
    );
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    const next = !video.muted;
    video.muted = next;
    setMuted(next);
  };

  const changeVolume = (value: number) => {
    const video = videoRef.current;
    if (!video) return;

    video.volume = value;
    video.muted = value === 0;

    setVolume(value);
    setMuted(value === 0);
  };

  const changeSpeed = (value: number) => {
    const video = videoRef.current;
    if (!video) return;

    video.playbackRate = value;
    setSpeed(value);
    setShowSettings(false);
  };

  const toggleFullscreen = async () => {
    const player = playerRef.current;
    if (!player) return;

    try {
      if (!document.fullscreenElement) {
        await player.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {}
  };

  useEffect(() => {
    const handleFullscreen = () => {
      setFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreen);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreen);
    };
  }, []);

  const handleVideoTap = () => {
    const now = Date.now();

    if (now - lastTap.current < 350) {
      togglePlay();
      lastTap.current = 0;
    } else {
      lastTap.current = now;
    }
  };

  const downloadMovie = () => {
    if (!videoUrl || !movie) return;

    const a = document.createElement("a");
    a.href = videoUrl;
    a.download = `${movie.title}.mp4`;
    a.target = "_blank";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  if (error && !movie) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-lg mb-4">{error}</p>
          <button
            onClick={() => loc(`/movie/${id}`)}
            className="px-5 py-2 rounded-lg bg-white text-black"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div ref={playerRef} className="watch-player">
      
      <video
        ref={videoRef}
        src={videoUrl}
        className="watch-video"
        playsInline
        preload="metadata"
        controls={false}
        onClick={handleVideoTap}
        onPlay={() => {
          setPlaying(true);
          setError("");
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          const current = e.currentTarget.currentTime;

          setProgress(current);

          if (current - lastSavedProgress.current >= 10) {
            lastSavedProgress.current = current;
            saveProgress(current);
          }
        }}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration);
          e.currentTarget.volume = volume;
        }}
        onError={() => {
          setError("This video could not be played.");
        }}
      >
        {movie.subtitleUrl && (
          <track
            kind="subtitles"
            src={movie.subtitleUrl}
            srcLang="en"
            label="English"
            default={captions}
          />
        )}
      </video>

      <div className="watch-topbar">
        <button
          className="watch-top-button"
          onClick={() => loc(`/movie/${id}`)}
        >
          <ArrowLeft size={20} />
          <span>{movie.title}</span>
        </button>
      </div>

      {!playing && (
        <button
          className="watch-center-play"
          onClick={togglePlay}
          aria-label="Play"
        >
          <Play size={32} fill="white" />
        </button>
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-black/80 text-white px-5 py-3 rounded-lg">
            {error}
          </div>
        </div>
      )}

      <div className="watch-controls">

        <input
          type="range"
          min="0"
          max={duration || 1}
          step="0.1"
          value={progress}
          onChange={(e) => {
            const value = Number(e.target.value);

            if (videoRef.current) {
              videoRef.current.currentTime = value;
            }

            setProgress(value);
          }}
          className="watch-progress"
        />

        <div className="watch-control-row">

          <button
            className="watch-control"
            onClick={() => seek(-10)}
            title="Back 10 seconds"
          >
            <RotateCcw size={19} />
            <span className="seek-number">10</span>
          </button>

          <button
            className="watch-control"
            onClick={togglePlay}
            title={playing ? "Pause" : "Play"}
          >
            {playing ? (
              <Pause size={21} />
            ) : (
              <Play size={21} fill="white" />
            )}
          </button>

          <button
            className="watch-control"
            onClick={() => seek(10)}
            title="Forward 10 seconds"
          >
            <RotateCw size={19} />
            <span className="seek-number">10</span>
          </button>

          <div className="watch-volume">
            <button
              className="watch-control"
              onClick={toggleMute}
              title={muted ? "Unmute" : "Mute"}
            >
              {muted ? (
                <VolumeX size={20} />
              ) : (
                <Volume2 size={20} />
              )}
            </button>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={muted ? 0 : volume}
              onChange={(e) => changeVolume(Number(e.target.value))}
              className="watch-volume-slider"
            />
          </div>

          <span className="watch-time">
            {formatTime(progress)} / {formatTime(duration)}
          </span>

          <div className="watch-spacer" />

          <button
            className={`watch-control ${captions ? "active" : ""}`}
            onClick={() => {
              if (!movie.subtitleUrl) return;

              const video = videoRef.current;
              if (!video) return;

              const next = !captions;
              setCaptions(next);

              for (const track of video.textTracks) {
                track.mode = next ? "showing" : "hidden";
              }
            }}
            title={
              movie.subtitleUrl
                ? "Subtitles"
                : "No subtitles available"
            }
          >
            <Captions size={20} />
          </button>

          <div className="watch-settings">
            <button
              className="watch-control"
              onClick={() => setShowSettings(!showSettings)}
              title="Playback settings"
            >
              <Settings size={20} />
            </button>

            {showSettings && (
              <div className="watch-settings-menu">
                <div className="watch-settings-title">
                  Playback speed
                </div>

                {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((value) => (
                  <button
                    key={value}
                    className={`watch-speed ${
                      speed === value ? "selected" : ""
                    }`}
                    onClick={() => changeSpeed(value)}
                  >
                    {value === 1 ? "Normal" : `${value}x`}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            className="watch-control"
            onClick={downloadMovie}
            title="Download"
          >
            <Download size={20} />
          </button>

          <button
            className="watch-control"
            onClick={toggleFullscreen}
            title="Fullscreen"
          >
            {fullscreen ? (
              <Minimize size={20} />
            ) : (
              <Maximize size={20} />
            )}
          </button>

        </div>
      </div>
    </div>
  );
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";

  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const secondsPart = total % 60;

  return `${minutes}:${secondsPart.toString().padStart(2, "0")}`;
}
