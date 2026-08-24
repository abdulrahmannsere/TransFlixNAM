import {useRef} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
import SeriesCard,{Series} from "./SeriesCard";

export default function SeriesRow({
  title,
  series
}:{
  title:string;
  series:Series[];
}){

  const ref=useRef<HTMLDivElement>(null);

  if(!series.length)return null;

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
          <h2>{title}</h2>
        </div>

        <div className="catalog-arrows">

          <button
            onClick={()=>scroll(-600)}
            aria-label="Previous"
          >
            <ChevronLeft size={19}/>
          </button>

          <button
            onClick={()=>scroll(600)}
            aria-label="Next"
          >
            <ChevronRight size={19}/>
          </button>

        </div>

      </div>

      <div
        ref={ref}
        className="catalog-row"
      >
        {series.map(item=>(
          <SeriesCard
            key={item.id}
            series={item}
          />
        ))}
      </div>

    </section>
  );
}
