import {Play,Plus,Heart,Star} from "lucide-react";
import {Link} from "wouter";

export interface Movie{
  id:number;
  title:string;
  description?:string;
  category:string;
  genre?:string;
  poster?:string;
  videoUrl?:string;
  releaseYear?:number;
  duration?:number;
  rating?:number;
  featured?:boolean;
}

interface Props{
  movie:Movie;
  onAddWatchlist?:(id:number)=>void;
  onFavorite?:(id:number)=>void;
}

export default function MovieCard({
  movie,
  onAddWatchlist,
  onFavorite
}:Props){

  const fallback="/fallback-poster.jpg";

  return(
    <article className="catalog-card">

      <Link href={`/movie/${movie.id}`}>
        <div className="catalog-poster">

          <img
            src={movie.poster||fallback}
            alt={movie.title}
            loading="lazy"
            onError={e=>{
              const img=e.currentTarget;
              if(img.src.endsWith(fallback))return;
              img.src=fallback;
            }}
          />

          <div className="catalog-overlay">
            <span className="catalog-play">
              <Play size={22} fill="currentColor"/>
            </span>
          </div>

          {movie.rating ? (
            <span className="catalog-rating">
              <Star size={10} fill="currentColor"/>
              {movie.rating}
            </span>
          ):null}

        </div>
      </Link>

      <div className="catalog-info">

        <Link href={`/movie/${movie.id}`}>
          <h3>{movie.title}</h3>
        </Link>

        <div className="catalog-meta">
          {movie.releaseYear&&<span>{movie.releaseYear}</span>}
          {movie.duration&&<span>{movie.duration}m</span>}
        </div>

        {movie.genre&&(
          <p>{movie.genre}</p>
        )}

        <div className="catalog-actions">

          {onAddWatchlist&&(
            <button
              onClick={()=>onAddWatchlist(movie.id)}
              aria-label="Add to watchlist"
            >
              <Plus size={15}/>
            </button>
          )}

          {onFavorite&&(
            <button
              onClick={()=>onFavorite(movie.id)}
              aria-label="Favorite"
            >
              <Heart size={15}/>
            </button>
          )}

        </div>

      </div>

    </article>
  );
}
