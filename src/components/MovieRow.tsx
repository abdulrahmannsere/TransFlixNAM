import {useRef} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
import MovieCard,{Movie} from "./MovieCard";

interface Props{
  title:string;
  badge?:string;
  movies:Movie[];
  onAddWatchlist?:(id:number)=>void;
  onFavorite?:(id:number)=>void;
}

export default function MovieRow({
  title,
  badge,
  movies,
  onAddWatchlist,
  onFavorite
}:Props){

  const ref=useRef<HTMLDivElement>(null);

  if(!movies.length)return null;

  const scroll=(amount:number)=>{
    ref.current?.scrollBy({
      left:amount,
      behavior:"smooth"
    });
  };

  return(
    <section className="catalog-section">

      <div className="catalog-section-head">

        <div>
          {badge&&<span className="catalog-badge">{badge}</span>}
          <h2>{title}</h2>
        </div>

        <div className="catalog-arrows">
          <button onClick={()=>scroll(-600)} aria-label="Previous">
            <ChevronLeft size={19}/>
          </button>

          <button onClick={()=>scroll(600)} aria-label="Next">
            <ChevronRight size={19}/>
          </button>
        </div>

      </div>

      <div
        ref={ref}
        className="catalog-row"
      >
        {movies.map(movie=>(
          <MovieCard
            key={movie.id}
            movie={movie}
            onAddWatchlist={onAddWatchlist}
            onFavorite={onFavorite}
          />
        ))}
      </div>

    </section>
  );
}
