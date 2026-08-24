import {useEffect,useState} from "react";
import {useLocation} from "wouter";
import {
  Shield,
  Lock,
  Plus,
  Trash2,
  Image,
  Film,
  Layers,
  Clapperboard
} from "lucide-react";

export default function AdminPage(){
  const[,loc]=useLocation();

  const[movies,setMovies]=useState<any[]>([]);
  const[series,setSeries]=useState<any[]>([]);
  const[selectedSeries,setSelectedSeries]=useState<any>(null);
  const[selectedSeason,setSelectedSeason]=useState<any>(null);

  const[oldPass,setOld]=useState("");
  const[newPass,setNew]=useState("");
  const[msg,setMsg]=useState("");

  const[uploadMsg,setUploadMsg]=useState("");
  const[seriesMsg,setSeriesMsg]=useState("");
  const[seasonMsg,setSeasonMsg]=useState("");
  const[episodeMsg,setEpisodeMsg]=useState("");

  const[poster,setPoster]=useState<File|null>(null);
  const[video,setVideo]=useState<File|null>(null);
  const[seriesPoster,setSeriesPoster]=useState<File|null>(null);
  const[episodeVideo,setEpisodeVideo]=useState<File|null>(null);

  const[form,setForm]=useState({
    title:"",
    category:"jr_translated",
    genre:"",
    releaseYear:"",
    duration:"",
    rating:"",
    description:"",
    featured:false
  });

  const[seriesForm,setSeriesForm]=useState({
    title:"",
    description:"",
    category:"",
    releaseYear:"",
    featured:false
  });

  const[seasonForm,setSeasonForm]=useState({
    seasonNumber:"",
    title:""
  });

  const[episodeForm,setEpisodeForm]=useState({
    episodeNumber:"",
    title:"",
    description:"",
    duration:""
  });

  useEffect(()=>{
    fetch("/api/auth/me",{credentials:"include"})
      .then(async r=>{
        if(!r.ok){
          loc("/login");
          return;
        }

        const d=await r.json();

        if(d.user.role!=="admin"){
          loc("/home");
          return;
        }

        await load();
        await loadSeries();
      })
      .catch(()=>{
        loc("/login");
      });
  },[]);

  const load=async()=>{
    try{
      const r=await fetch("/api/movies");

      if(!r.ok)return;

      const d=await r.json();
      setMovies(d.movies||[]);
    }catch{}
  };

  const loadSeries=async()=>{
    try{
      const r=await fetch("/api/series");

      if(!r.ok)return;

      const d=await r.json();
      setSeries(d.series||[]);
    }catch{}
  };

  const loadSeriesDetails=async(id:number)=>{
    try{
      const r=await fetch(`/api/series/${id}`);

      if(!r.ok){
        setSelectedSeries(null);
        setSelectedSeason(null);
        return;
      }

      const d=await r.json();

      setSelectedSeries(d);
      setSelectedSeason(null);
    }catch{
      setSelectedSeries(null);
      setSelectedSeason(null);
    }
  };

  const password=async(e:React.FormEvent)=>{
    e.preventDefault();
    setMsg("");

    try{
      const r=await fetch("/api/admin/password",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        credentials:"include",
        body:JSON.stringify({
          currentPassword:oldPass,
          newPassword:newPass
        })
      });

      const d=await r.json();

      setMsg(
        r.ok
          ?"Password changed successfully."
          :d.error||"Failed"
      );

      if(r.ok){
        setOld("");
        setNew("");
      }
    }catch{
      setMsg("Connection failed.");
    }
  };

  const add=async(e:React.FormEvent)=>{
    e.preventDefault();
    setUploadMsg("");

    if(!poster){
      setUploadMsg("Please choose a movie poster.");
      return;
    }

    if(!video){
      setUploadMsg("Please choose the movie video.");
      return;
    }

    const data=new FormData();

    data.append("title",form.title);
    data.append("category",form.category);
    data.append("genre",form.genre);
    data.append("releaseYear",form.releaseYear);
    data.append("duration",form.duration);
    data.append("rating",form.rating);
    data.append("description",form.description);
    data.append("featured",String(form.featured));
    data.append("poster",poster);
    data.append("video",video);

    setUploadMsg("Uploading movie...");

    try{
      const r=await fetch("/api/admin/movies",{
        method:"POST",
        credentials:"include",
        body:data
      });

      const d=await r.json();

      if(!r.ok){
        setUploadMsg(d.error||"Upload failed.");
        return;
      }

      setUploadMsg("Movie added successfully.");

      setForm({
        title:"",
        category:"jr_translated",
        genre:"",
        releaseYear:"",
        duration:"",
        rating:"",
        description:"",
        featured:false
      });

      setPoster(null);
      setVideo(null);

      const posterInput=document.getElementById(
        "posterInput"
      ) as HTMLInputElement|null;

      const videoInput=document.getElementById(
        "videoInput"
      ) as HTMLInputElement|null;

      if(posterInput)posterInput.value="";
      if(videoInput)videoInput.value="";

      await load();
    }catch{
      setUploadMsg("Connection failed.");
    }
  };

  const del=async(id:number)=>{
    if(!confirm("Delete this movie?"))return;

    try{
      await fetch(`/api/admin/movies/${id}`,{
        method:"DELETE",
        credentials:"include"
      });

      await load();
    }catch{}
  };

  const createSeries=async(e:React.FormEvent)=>{
    e.preventDefault();
    setSeriesMsg("");

    if(!seriesForm.title.trim()){
      setSeriesMsg("Series title is required.");
      return;
    }

    const data=new FormData();

    data.append("title",seriesForm.title);
    data.append("description",seriesForm.description);
    data.append("category",seriesForm.category);
    data.append("releaseYear",seriesForm.releaseYear);
    data.append("featured",String(seriesForm.featured));

    if(seriesPoster){
      data.append("poster",seriesPoster);
    }

    setSeriesMsg("Creating series...");

    try{
      const r=await fetch("/api/admin/series",{
        method:"POST",
        credentials:"include",
        body:data
      });

      const d=await r.json();

      if(!r.ok){
        setSeriesMsg(d.error||"Failed to create series.");
        return;
      }

      setSeriesMsg("Series created successfully.");

      setSeriesForm({
        title:"",
        description:"",
        category:"",
        releaseYear:"",
        featured:false
      });

      setSeriesPoster(null);

      const input=document.getElementById(
        "seriesPosterInput"
      ) as HTMLInputElement|null;

      if(input)input.value="";

      await loadSeries();

      if(d.seriesId){
        await loadSeriesDetails(Number(d.seriesId));
      }
    }catch{
      setSeriesMsg("Connection failed.");
    }
  };

  const createSeason=async(e:React.FormEvent)=>{
    e.preventDefault();
    setSeasonMsg("");

    if(!selectedSeries?.series?.id){
      setSeasonMsg("Select a series first.");
      return;
    }

    const seasonNumber=Number(seasonForm.seasonNumber);

    if(!Number.isInteger(seasonNumber)||seasonNumber<=0){
      setSeasonMsg("Enter a valid season number.");
      return;
    }

    setSeasonMsg("Creating season...");

    try{
      const r=await fetch(
        `/api/admin/series/${selectedSeries.series.id}/seasons`,
        {
          method:"POST",
          headers:{"Content-Type":"application/json"},
          credentials:"include",
          body:JSON.stringify({
            seasonNumber,
            title:seasonForm.title
          })
        }
      );

      const d=await r.json();

      if(!r.ok){
        setSeasonMsg(d.error||"Failed to create season.");
        return;
      }

      setSeasonMsg("Season created successfully.");

      setSeasonForm({
        seasonNumber:"",
        title:""
      });

      await loadSeries();
      await loadSeriesDetails(selectedSeries.series.id);
    }catch{
      setSeasonMsg("Connection failed.");
    }
  };

  const createEpisode=async(e:React.FormEvent)=>{
    e.preventDefault();
    setEpisodeMsg("");

    if(!selectedSeason?.id){
      setEpisodeMsg("Select a season first.");
      return;
    }

    if(!episodeVideo){
      setEpisodeMsg("Please choose an episode video.");
      return;
    }

    const episodeNumber=Number(episodeForm.episodeNumber);

    if(!Number.isInteger(episodeNumber)||episodeNumber<=0){
      setEpisodeMsg("Enter a valid episode number.");
      return;
    }

    if(!episodeForm.title.trim()){
      setEpisodeMsg("Episode title is required.");
      return;
    }

    const data=new FormData();

    data.append(
      "episodeNumber",
      String(episodeNumber)
    );

    data.append("title",episodeForm.title);
    data.append("description",episodeForm.description);
    data.append("duration",episodeForm.duration);
    data.append("video",episodeVideo);

    setEpisodeMsg("Uploading episode...");

    try{
      const r=await fetch(
        `/api/admin/seasons/${selectedSeason.id}/episodes`,
        {
          method:"POST",
          credentials:"include",
          body:data
        }
      );

      const d=await r.json();

      if(!r.ok){
        setEpisodeMsg(
          d.error||"Failed to upload episode."
        );
        return;
      }

      setEpisodeMsg("Episode added successfully.");

      setEpisodeForm({
        episodeNumber:"",
        title:"",
        description:"",
        duration:""
      });

      setEpisodeVideo(null);

      const input=document.getElementById(
        "episodeVideoInput"
      ) as HTMLInputElement|null;

      if(input)input.value="";

      await loadSeriesDetails(selectedSeries.series.id);
      await loadSeries();
    }catch{
      setEpisodeMsg("Connection failed.");
    }
  };

  const deleteEpisode=async(id:number)=>{
    if(!confirm("Delete this episode?"))return;

    try{
      const r=await fetch(`/api/admin/episodes/${id}`,{
        method:"DELETE",
        credentials:"include"
      });

      const d=await r.json();

      if(!r.ok){
        alert(d.error||"Failed to delete episode.");
        return;
      }

      await loadSeriesDetails(selectedSeries.series.id);
      await loadSeries();
    }catch{
      alert("Connection failed.");
    }
  };

  const deleteSeason=async(id:number)=>{
    if(!confirm("Delete this season and all its episodes?"))return;

    try{
      const r=await fetch(`/api/admin/seasons/${id}`,{
        method:"DELETE",
        credentials:"include"
      });

      const d=await r.json();

      if(!r.ok){
        alert(d.error||"Failed to delete season.");
        return;
      }

      setSelectedSeason(null);
      await loadSeriesDetails(selectedSeries.series.id);
      await loadSeries();
    }catch{
      alert("Connection failed.");
    }
  };

  const deleteSeries=async()=>{
    if(!selectedSeries?.series?.id)return;

    if(!confirm(
      `Delete "${selectedSeries.series.title}" and all its seasons and episodes?`
    ))return;

    try{
      const r=await fetch(
        `/api/admin/series/${selectedSeries.series.id}`,
        {
          method:"DELETE",
          credentials:"include"
        }
      );

      const d=await r.json();

      if(!r.ok){
        alert(d.error||"Failed to delete series.");
        return;
      }

      setSelectedSeries(null);
      setSelectedSeason(null);
      await loadSeries();
    }catch{
      alert("Connection failed.");
    }
  };

  const selectedEpisodes=
    selectedSeries?.episodes?.filter(
      (e:any)=>e.seasonId===selectedSeason?.id
    )||[];

  return(
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto px-4 py-10">

        <div className="flex justify-between items-center mb-8 gap-4">
          <h1 className="text-3xl font-black">
            <Shield className="inline text-red-500"/>
            {" "}Admin Dashboard
          </h1>

          <button
            className="btn-red px-4 py-2 rounded"
            onClick={()=>loc("/home")}
          >
            Home
          </button>
        </div>

        {/* PASSWORD + MOVIE UPLOAD */}

        <div className="grid lg:grid-cols-3 gap-6">

          <section className="glass p-6 rounded-xl">
            <h2 className="font-bold mb-4">
              <Lock className="inline"/>
              {" "}Change Admin Password
            </h2>

            <form
              onSubmit={password}
              className="flex flex-col gap-3"
            >
              <input
                className="input-dark p-3 rounded"
                type="password"
                placeholder="Current password"
                value={oldPass}
                onChange={e=>setOld(e.target.value)}
                required
              />

              <input
                className="input-dark p-3 rounded"
                type="password"
                placeholder="New password (12+ chars)"
                minLength={12}
                value={newPass}
                onChange={e=>setNew(e.target.value)}
                required
              />

              <button className="btn-red p-3 rounded">
                Change Password
              </button>

              {msg&&(
                <p className="text-sm text-gray-300">
                  {msg}
                </p>
              )}
            </form>
          </section>

          <section className="glass p-6 rounded-xl lg:col-span-2">
            <h2 className="font-bold mb-5">
              <Plus className="inline"/>
              {" "}Add Movie
            </h2>

            <form
              onSubmit={add}
              className="grid sm:grid-cols-2 gap-3"
            >
              <input
                className="input-dark p-3 rounded"
                placeholder="Movie title"
                value={form.title}
                onChange={e=>setForm({
                  ...form,
                  title:e.target.value
                })}
                required
              />

              <select
                className="input-dark p-3 rounded"
                value={form.category}
                onChange={e=>setForm({
                  ...form,
                  category:e.target.value
                })}
              >
                <option value="jr_translated">
                  JR Translated
                </option>
                <option value="animation">
                  Animation
                </option>
                <option value="anime">
                  Anime
                </option>
              </select>

              <input
                className="input-dark p-3 rounded"
                placeholder="Genre"
                value={form.genre}
                onChange={e=>setForm({
                  ...form,
                  genre:e.target.value
                })}
              />

              <input
                className="input-dark p-3 rounded"
                placeholder="Release year"
                value={form.releaseYear}
                onChange={e=>setForm({
                  ...form,
                  releaseYear:e.target.value
                })}
              />

              <input
                className="input-dark p-3 rounded"
                placeholder="Duration (minutes)"
                value={form.duration}
                onChange={e=>setForm({
                  ...form,
                  duration:e.target.value
                })}
              />

              <input
                className="input-dark p-3 rounded"
                placeholder="Rating"
                value={form.rating}
                onChange={e=>setForm({
                  ...form,
                  rating:e.target.value
                })}
              />

              <textarea
                className="input-dark p-3 rounded sm:col-span-2"
                placeholder="Description"
                value={form.description}
                onChange={e=>setForm({
                  ...form,
                  description:e.target.value
                })}
              />

              <label className="glass p-4 rounded-lg cursor-pointer">
                <div className="flex items-center gap-2 font-semibold mb-2">
                  <Image size={18}/>
                  Movie Poster
                </div>

                <input
                  id="posterInput"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={e=>setPoster(
                    e.target.files?.[0]||null
                  )}
                  className="w-full text-sm"
                  required
                />

                {poster&&(
                  <p className="text-xs text-gray-400 mt-2">
                    {poster.name}
                  </p>
                )}
              </label>

              <label className="glass p-4 rounded-lg cursor-pointer">
                <div className="flex items-center gap-2 font-semibold mb-2">
                  <Film size={18}/>
                  Movie Video
                </div>

                <input
                  id="videoInput"
                  type="file"
                  accept="video/mp4,video/webm,video/ogg,video/x-matroska,.mkv"
                  onChange={e=>setVideo(
                    e.target.files?.[0]||null
                  )}
                  className="w-full text-sm"
                  required
                />

                {video&&(
                  <p className="text-xs text-gray-400 mt-2">
                    {video.name}
                  </p>
                )}
              </label>

              <label className="flex gap-2 items-center sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={e=>setForm({
                    ...form,
                    featured:e.target.checked
                  })}
                />
                Featured movie
              </label>

              {uploadMsg&&(
                <p className="text-sm text-gray-300 sm:col-span-2">
                  {uploadMsg}
                </p>
              )}

              <button className="btn-red p-3 rounded sm:col-span-2">
                Upload & Add Movie
              </button>
            </form>
          </section>
        </div>

        {/* MOVIE MANAGEMENT */}

        <section className="mt-8 glass p-6 rounded-xl">
          <h2 className="font-bold mb-4">
            Manage Movies
          </h2>

          <div className="space-y-2">
            {!movies.length&&(
              <p className="text-gray-500">
                No movies found.
              </p>
            )}

            {movies.map(m=>(
              <div
                key={m.id}
                className="flex items-center justify-between border-b border-gray-800 py-3"
              >
                <span>
                  {m.title}
                  <small className="text-gray-500">
                    {" "}({m.category})
                  </small>
                </span>

                <button
                  onClick={()=>del(m.id)}
                  className="text-red-500"
                >
                  <Trash2 size={17}/>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* SERIES MANAGEMENT */}

        <section className="mt-8 glass p-6 rounded-xl">
          <h2 className="font-bold text-xl mb-5">
            <Layers className="inline text-red-500"/>
            {" "}Series Management
          </h2>

          <div className="grid lg:grid-cols-2 gap-6">

            {/* CREATE SERIES */}

            <div>
              <h3 className="font-semibold mb-3">
                Create Series
              </h3>

              <form
                onSubmit={createSeries}
                className="flex flex-col gap-3"
              >
                <input
                  className="input-dark p-3 rounded"
                  placeholder="Series title"
                  value={seriesForm.title}
                  onChange={e=>setSeriesForm({
                    ...seriesForm,
                    title:e.target.value
                  })}
                  required
                />

                <textarea
                  className="input-dark p-3 rounded"
                  placeholder="Series description"
                  value={seriesForm.description}
                  onChange={e=>setSeriesForm({
                    ...seriesForm,
                    description:e.target.value
                  })}
                />

                <select
                  className="input-dark p-3 rounded"
                  value={seriesForm.category}
                  onChange={e=>setSeriesForm({
                    ...seriesForm,
                    category:e.target.value
                  })}
                  required
                >
                  <option value="">Select category</option>
                  <option value="Action">Action</option>
                  <option value="Adventure">Adventure</option>
                  <option value="Animation">Animation</option>
                  <option value="Comedy">Comedy</option>
                  <option value="Drama">Drama</option>
                  <option value="Horror">Horror</option>
                  <option value="Romance">Romance</option>
                  <option value="Sci-Fi">Sci-Fi</option>
                  <option value="Thriller">Thriller</option>
                  <option value="Documentary">Documentary</option>
                </select>

                <input
                  className="input-dark p-3 rounded"
                  placeholder="Release year"
                  value={seriesForm.releaseYear}
                  onChange={e=>setSeriesForm({
                    ...seriesForm,
                    releaseYear:e.target.value
                  })}
                />

                <label className="glass p-4 rounded-lg cursor-pointer">
                  <div className="flex items-center gap-2 font-semibold mb-2">
                    <Image size={18}/>
                    Series Poster
                  </div>

                  <input
                    id="seriesPosterInput"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={e=>setSeriesPoster(
                      e.target.files?.[0]||null
                    )}
                    className="w-full text-sm"
                  />

                  {seriesPoster&&(
                    <p className="text-xs text-gray-400 mt-2">
                      {seriesPoster.name}
                    </p>
                  )}
                </label>

                <label className="flex gap-2 items-center">
                  <input
                    type="checkbox"
                    checked={seriesForm.featured}
                    onChange={e=>setSeriesForm({
                      ...seriesForm,
                      featured:e.target.checked
                    })}
                  />
                  Featured series
                </label>

                {seriesMsg&&(
                  <p className="text-sm text-gray-300">
                    {seriesMsg}
                  </p>
                )}

                <button className="btn-red p-3 rounded">
                  Create Series
                </button>
              </form>
            </div>

            {/* SERIES LIST */}

            <div>
              <h3 className="font-semibold mb-3">
                Existing Series
              </h3>

              {!series.length&&(
                <p className="text-gray-500">
                  No series have been added yet.
                </p>
              )}

              <div className="space-y-2">
                {series.map(s=>(
                  <button
                    key={s.id}
                    type="button"
                    onClick={()=>loadSeriesDetails(s.id)}
                    className={`w-full text-left p-3 rounded-lg border ${
                      selectedSeries?.series?.id===s.id
                        ?"border-red-500 bg-red-500/10"
                        :"border-gray-800"
                    }`}
                  >
                    <div className="font-semibold">
                      {s.title}
                    </div>

                    <div className="text-xs text-gray-500 mt-1">
                      {s.seasonCount||0} season
                      {(s.seasonCount||0)===1?"":"s"}
                      {" • "}
                      {s.episodeCount||0} episode
                      {(s.episodeCount||0)===1?"":"s"}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SELECTED SERIES */}

        {selectedSeries&&(
          <section className="mt-8 glass p-6 rounded-xl">

            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <Clapperboard className="text-red-500"/>
                <h2 className="font-bold text-xl">
                  {selectedSeries.series.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={deleteSeries}
                className="text-red-500 hover:text-red-400"
                title="Delete series"
              >
                <Trash2 size={18}/>
              </button>
            </div>

            {selectedSeries.series.description&&(
              <p className="text-gray-400 text-sm mb-6">
                {selectedSeries.series.description}
              </p>
            )}

            <div className="grid lg:grid-cols-2 gap-6">

              {/* SEASONS */}

              <div>
                <h3 className="font-semibold mb-3">
                  <Layers
                    className="inline"
                    size={18}
                  />
                  {" "}Seasons
                </h3>

                <div className="space-y-2 mb-5">
                  {!selectedSeries.seasons?.length&&(
                    <p className="text-gray-500">
                      No seasons yet.
                    </p>
                  )}

                  {(selectedSeries.seasons||[]).map((s:any)=>(
                    <div
                      key={s.id}
                      className={`flex items-center gap-2 p-2 rounded-lg border ${
                        selectedSeason?.id===s.id
                          ?"border-red-500 bg-red-500/10"
                          :"border-gray-800"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={()=>setSelectedSeason(s)}
                        className="flex-1 text-left p-1"
                      >
                        <div className="font-semibold">
                          {s.title||`Season ${s.seasonNumber}`}
                        </div>

                        <div className="text-xs text-gray-500">
                          Season {s.seasonNumber}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={()=>deleteSeason(s.id)}
                        className="text-red-500 hover:text-red-400 p-2"
                        title="Delete season"
                      >
                        <Trash2 size={17}/>
                      </button>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={createSeason}
                  className="flex flex-col gap-3"
                >
                  <h4 className="font-semibold">
                    Add Season
                  </h4>

                  <input
                    className="input-dark p-3 rounded"
                    type="number"
                    min="1"
                    placeholder="Season number"
                    value={seasonForm.seasonNumber}
                    onChange={e=>setSeasonForm({
                      ...seasonForm,
                      seasonNumber:e.target.value
                    })}
                    required
                  />

                  <input
                    className="input-dark p-3 rounded"
                    placeholder="Season title (optional)"
                    value={seasonForm.title}
                    onChange={e=>setSeasonForm({
                      ...seasonForm,
                      title:e.target.value
                    })}
                  />

                  {seasonMsg&&(
                    <p className="text-sm text-gray-300">
                      {seasonMsg}
                    </p>
                  )}

                  <button className="btn-red p-3 rounded">
                    <Plus
                      size={17}
                      className="inline mr-1"
                    />
                    Create Season
                  </button>
                </form>
              </div>

              {/* EPISODES */}

              <div>
                <h3 className="font-semibold mb-3">
                  <Film
                    className="inline"
                    size={18}
                  />
                  {" "}Episodes
                </h3>

                {!selectedSeason&&(
                  <p className="text-gray-500 mb-5">
                    Select a season to manage its episodes.
                  </p>
                )}

                {selectedSeason&&(
                  <>
                    <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/5 mb-5">
                      <div className="font-semibold">
                        {selectedSeason.title||
                          `Season ${selectedSeason.seasonNumber}`}
                      </div>

                      <div className="text-xs text-gray-500">
                        Season {selectedSeason.seasonNumber}
                      </div>
                    </div>

                    <form
                      onSubmit={createEpisode}
                      className="flex flex-col gap-3"
                    >
                      <input
                        className="input-dark p-3 rounded"
                        type="number"
                        min="1"
                        placeholder="Episode number"
                        value={episodeForm.episodeNumber}
                        onChange={e=>setEpisodeForm({
                          ...episodeForm,
                          episodeNumber:e.target.value
                        })}
                        required
                      />

                      <input
                        className="input-dark p-3 rounded"
                        placeholder="Episode title"
                        value={episodeForm.title}
                        onChange={e=>setEpisodeForm({
                          ...episodeForm,
                          title:e.target.value
                        })}
                        required
                      />

                      <textarea
                        className="input-dark p-3 rounded"
                        placeholder="Episode description"
                        value={episodeForm.description}
                        onChange={e=>setEpisodeForm({
                          ...episodeForm,
                          description:e.target.value
                        })}
                      />

                      <input
                        className="input-dark p-3 rounded"
                        type="number"
                        min="0"
                        placeholder="Duration (minutes)"
                        value={episodeForm.duration}
                        onChange={e=>setEpisodeForm({
                          ...episodeForm,
                          duration:e.target.value
                        })}
                      />

                      <label className="glass p-4 rounded-lg cursor-pointer">
                        <div className="flex items-center gap-2 font-semibold mb-2">
                          <Film size={18}/>
                          Episode Video
                        </div>

                        <input
                          id="episodeVideoInput"
                          type="file"
                          accept="video/mp4,video/webm,video/ogg,video/x-matroska,.mkv"
                          onChange={e=>setEpisodeVideo(
                            e.target.files?.[0]||null
                          )}
                          className="w-full text-sm"
                          required
                        />

                        {episodeVideo&&(
                          <p className="text-xs text-gray-400 mt-2">
                            {episodeVideo.name}
                          </p>
                        )}
                      </label>

                      {episodeMsg&&(
                        <p className="text-sm text-gray-300">
                          {episodeMsg}
                        </p>
                      )}

                      <button className="btn-red p-3 rounded">
                        Upload Episode
                      </button>
                    </form>

                    <div className="mt-6">
                      <h4 className="font-semibold mb-3">
                        Episodes in this season
                      </h4>

                      {!selectedEpisodes.length&&(
                        <p className="text-gray-500">
                          No episodes yet.
                        </p>
                      )}

                      <div className="space-y-2">
                        {selectedEpisodes.map((e:any)=>(
                          <div
                            key={e.id}
                            className="flex items-center justify-between gap-3 border-b border-gray-800 py-3"
                          >
                            <div>
                              <div className="font-semibold">
                                Episode {e.episodeNumber}: {e.title}
                              </div>

                              <div className="text-xs text-gray-500 mt-1">
                                {e.duration||0} minutes
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={()=>deleteEpisode(e.id)}
                              className="text-red-500 hover:text-red-400 p-2"
                              title="Delete episode"
                            >
                              <Trash2 size={17}/>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

      </div>
    </div>
  );
}
