import {Play} from "lucide-react";
import {Link} from "wouter";

export interface Series{
  id:number;
  title:string;
  description?:string;
  category?:string;
  poster?:string;
  releaseYear?:number;
  featured?:number;
  seasonCount?:number;
  episodeCount?:number;
}

export default function SeriesCard({series}:{
  series:Series;
}){

  const fallback="/fallback-poster.jpg";

  return(
    <article className="catalog-card">

      <Link href={`/series/${series.id}`}>
        <div className="catalog-poster">

          <img
            src={series.poster||fallback}
            alt={series.title}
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

          {series.category&&(
            <span className="catalog-badge">
              {series.category}
            </span>
          )}

        </div>
      </Link>

      <div className="catalog-info">

        <Link href={`/series/${series.id}`}>
          <h3>{series.title}</h3>
        </Link>

        <div className="catalog-meta">

          {series.releaseYear&&(
            <span>{series.releaseYear}</span>
          )}

          {series.seasonCount!==undefined&&(
            <span>
              {series.seasonCount}
              {series.seasonCount===1?" Season":" Seasons"}
            </span>
          )}

          {series.episodeCount!==undefined&&(
            <span>
              {series.episodeCount}
              {series.episodeCount===1?" Episode":" Episodes"}
            </span>
          )}

        </div>

      </div>

    </article>
  );
}
