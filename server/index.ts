import {Hono} from "hono";import {serve} from "@hono/node-server";import Database from "better-sqlite3";import bcrypt from "bcryptjs";import crypto from "node:crypto";import fs from "node:fs";import path from "node:path";
const dataDir=path.resolve(process.env.DATA_DIR||"data");fs.mkdirSync(dataDir,{recursive:true});const db=new Database(path.join(dataDir,"transflixnam.db"));db.pragma("journal_mode = WAL");
db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT,username TEXT NOT NULL UNIQUE,email TEXT NOT NULL UNIQUE,password TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'user',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS movies(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,description TEXT,category TEXT NOT NULL,genre TEXT,poster TEXT,video_url TEXT,release_year INTEGER,duration INTEGER,rating REAL DEFAULT 0,featured INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS watchlist(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,movie_id INTEGER NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,movie_id));
CREATE TABLE IF NOT EXISTS favorites(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,movie_id INTEGER NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,movie_id));
CREATE TABLE IF NOT EXISTS watch_history(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,movie_id INTEGER NOT NULL,progress INTEGER DEFAULT 0,updated_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,movie_id));
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,user_id INTEGER NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS series(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'series',
  poster TEXT,
  release_year INTEGER,
  featured INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS seasons(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  series_id INTEGER NOT NULL,
  season_number INTEGER NOT NULL,
  title TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(series_id,season_number)
);
CREATE TABLE IF NOT EXISTS episodes(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  season_id INTEGER NOT NULL,
  episode_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  video_url TEXT,
  duration INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(season_id,episode_number)
);`);
const app=new Hono();
app.get("/api/health",c=>c.json({ok:true,status:"healthy"}));
const uploadRoot=path.resolve(process.env.UPLOAD_DIR||path.join(process.env.HOME||".","storage","shared","TransFlixNAM"));
const moviesRoot=path.join(uploadRoot,"movies");
const postersRoot=path.join(uploadRoot,"posters");
fs.mkdirSync(moviesRoot,{recursive:true});
fs.mkdirSync(postersRoot,{recursive:true});const attempts=new Map<string,{n:number,t:number}>();const secureHeaders=(c:any)=>{c.header("X-Content-Type-Options","nosniff");c.header("X-Frame-Options","DENY");c.header("Referrer-Policy","strict-origin-when-cross-origin");c.header("Content-Security-Policy","default-src 'self' https:; img-src 'self' https: data:; media-src 'self' https:; style-src 'self' 'unsafe-inline' https:; script-src 'self' 'unsafe-inline'");return c};
app.use("*",async(c,next)=>{secureHeaders(c);await next()});
const cookie=(c:any,name:string,value:string,maxAge:number)=>c.header("Set-Cookie",`${name}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${process.env.NODE_ENV==="production"?"; Secure":""}`);
function clientIp(c:any){return c.req.header("x-forwarded-for")?.split(",")[0]?.trim()||"unknown"}
function limited(c:any){const k=clientIp(c),now=Date.now(),x=attempts.get(k);if(!x||now-x.t>15*60*1000){attempts.set(k,{n:1,t:now});return false}x.n++;return x.n>20}
async function body(c:any){try{return await c.req.json()}catch{return {}}}
function userFrom(c:any){const raw=c.req.header("Cookie")||"",m=raw.match(/tfn_session=([^;]+)/);if(!m)return null;const s=db.prepare("SELECT user_id FROM sessions WHERE id=? AND expires_at>?").get(m[1],Date.now()) as any;if(!s)return null;return db.prepare("SELECT id,username,email,role FROM users WHERE id=?").get(s.user_id) as any}
function auth(c:any){const u=userFrom(c);if(!u)throw new Error("UNAUTH");return u}
function admin(c:any){const u=auth(c);if(u.role!=="admin")throw new Error("FORBIDDEN");return u}
app.post("/api/auth/register",async c=>{if(limited(c))return c.json({error:"Too many attempts. Try again later."},{status:429});const b=await body(c);if(!b.username||!b.email||!b.password||String(b.password).length<8)return c.json({error:"Username, email and an 8+ character password are required."},{status:400});try{const hash=await bcrypt.hash(b.password,12);const r=db.prepare("INSERT INTO users(username,email,password) VALUES(?,?,?)").run(b.username.trim(),b.email.trim().toLowerCase(),hash);const u=db.prepare("SELECT id,username,email,role FROM users WHERE id=?").get(r.lastInsertRowid) as any;const sid=crypto.randomBytes(32).toString("hex");db.prepare("INSERT INTO sessions(id,user_id,expires_at) VALUES(?,?,?)").run(sid,u.id,Date.now()+1000*60*60*24*14);cookie(c,"tfn_session",sid,60*60*24*14);return c.json({user:u})}catch{return c.json({error:"Username or email is already in use."},{status:409})}});
app.post("/api/auth/login",async c=>{if(limited(c))return c.json({error:"Too many attempts. Try again later."},{status:429});const b=await body(c);const u=db.prepare("SELECT * FROM users WHERE username=?").get(String(b.username||"")) as any;if(!u||!(await bcrypt.compare(String(b.password||""),u.password)))return c.json({error:"Invalid username or password."},{status:401});const sid=crypto.randomBytes(32).toString("hex");db.prepare("INSERT INTO sessions(id,user_id,expires_at) VALUES(?,?,?)").run(sid,u.id,Date.now()+1000*60*60*24*14);cookie(c,"tfn_session",sid,60*60*24*14);return c.json({user:{id:u.id,username:u.username,email:u.email,role:u.role}})});
app.post("/api/auth/logout",c=>{const raw=c.req.header("Cookie")||"",m=raw.match(/tfn_session=([^;]+)/);if(m)db.prepare("DELETE FROM sessions WHERE id=?").run(m[1]);cookie(c,"tfn_session","",0);return c.json({ok:true})});
app.get("/api/auth/me",c=>{const u=userFrom(c);return u?c.json({user:u}):c.json({error:"Unauthorized"},{status:401})});
app.get("/api/movies",c=>{const featured=c.req.query("featured");const cat=c.req.query("category");let q="SELECT id,title,description,category,genre,poster,video_url as videoUrl,release_year as releaseYear,duration,rating,featured FROM movies";const w:string[]=[];const p:any[]=[];if(featured){w.push("featured=1")}if(cat){w.push("category=?");p.push(cat)}if(w.length)q+=" WHERE "+w.join(" AND ");q+=" ORDER BY created_at DESC";return c.json({movies:db.prepare(q).all(...p)})});
app.get("/api/movies/:id",c=>{const m=db.prepare("SELECT id,title,description,category,genre,poster,video_url as videoUrl,release_year as releaseYear,duration,rating,featured FROM movies WHERE id=?").get(c.req.param("id"));return m?c.json({movie:m}):c.json({error:"Movie not found"},{status:404})});
app.post("/api/watchlist",async c=>{try{const u=auth(c);const b=await body(c);const movieId=Number(b.movieId);if(!movieId)return c.json({error:"Invalid movie ID"},{status:400});db.prepare("INSERT OR IGNORE INTO watchlist(user_id,movie_id) VALUES(?,?)").run(u.id,movieId);return c.json({ok:true})}catch{return c.json({error:"Unauthorized"},{status:401})}});
app.get("/api/watchlist",c=>{try{const u=auth(c);const rows=db.prepare("SELECT w.id,m.id as movie_id,m.title,m.poster,m.genre,m.release_year as releaseYear FROM watchlist w JOIN movies m ON m.id=w.movie_id WHERE w.user_id=? ORDER BY w.created_at DESC").all(u.id) as any[];return c.json({watchlist:rows.map(x=>({id:x.id,movie:{id:x.movie_id,title:x.title,poster:x.poster,genre:x.genre,releaseYear:x.releaseYear}}))})}catch{return c.json({error:"Unauthorized"},{status:401})}});
app.delete("/api/watchlist/:movieId",c=>{try{const u=auth(c);db.prepare("DELETE FROM watchlist WHERE user_id=? AND movie_id=?").run(u.id,c.req.param("movieId"));return c.json({ok:true})}catch{return c.json({error:"Unauthorized"},{status:401})}});
app.post("/api/favorites",c=>{try{const u=auth(c);const b=body(c);return b.then((x:any)=>{db.prepare("INSERT OR IGNORE INTO favorites(user_id,movie_id) VALUES(?,?)").run(u.id,Number(x.movieId));return c.json({ok:true})})}catch{return c.json({error:"Unauthorized"},{status:401})}});
app.get("/api/favorites",c=>{try{const u=auth(c);const rows=db.prepare("SELECT f.id,m.id as movie_id,m.title,m.poster,m.genre,m.release_year as releaseYear FROM favorites f JOIN movies m ON m.id=f.movie_id WHERE f.user_id=? ORDER BY f.created_at DESC").all(u.id) as any[];return c.json({favorites:rows.map(x=>({id:x.id,movie:{id:x.movie_id,title:x.title,poster:x.poster,genre:x.genre,releaseYear:x.releaseYear}}))})}catch{return c.json({error:"Unauthorized"},{status:401})}});
app.delete("/api/favorites/:movieId",c=>{try{const u=auth(c);db.prepare("DELETE FROM favorites WHERE user_id=? AND movie_id=?").run(u.id,c.req.param("movieId"));return c.json({ok:true})}catch{return c.json({error:"Unauthorized"},{status:401})}});
app.get("/api/history",c=>{try{const u=auth(c);const rows=db.prepare("SELECT h.movie_id,h.progress,h.updated_at,m.title,m.poster,m.genre,m.release_year as releaseYear FROM watch_history h JOIN movies m ON m.id=h.movie_id WHERE h.user_id=? AND h.progress>0 ORDER BY h.updated_at DESC").all(u.id) as any[];return c.json({history:rows.map(x=>({movie:{id:x.movie_id,title:x.title,poster:x.poster,genre:x.genre,releaseYear:x.releaseYear},progress:x.progress,updatedAt:x.updated_at}))})}catch{return c.json({error:"Unauthorized"},{status:401})}});
app.post("/api/history",async c=>{try{const u=auth(c),b=await body(c);db.prepare("INSERT INTO watch_history(user_id,movie_id,progress,updated_at) VALUES(?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(user_id,movie_id) DO UPDATE SET progress=excluded.progress,updated_at=CURRENT_TIMESTAMP").run(u.id,Number(b.movieId),Number(b.progress)||0);return c.json({ok:true})}catch{return c.json({error:"Unauthorized"},{status:401})}});
app.post("/api/admin/password",async c=>{try{const u=admin(c),b=await body(c);if(!b.newPassword||String(b.newPassword).length<12)return c.json({error:"New password must be at least 12 characters."},{status:400});const full=db.prepare("SELECT password FROM users WHERE id=?").get(u.id) as any;if(!(await bcrypt.compare(String(b.currentPassword||""),full.password)))return c.json({error:"Current password is incorrect."},{status:400});db.prepare("UPDATE users SET password=? WHERE id=?").run(await bcrypt.hash(b.newPassword,12),u.id);db.prepare("DELETE FROM sessions WHERE user_id=?").run(u.id);return c.json({ok:true})}catch(e:any){return c.json({error:e.message==="FORBIDDEN"?"Forbidden":"Unauthorized"},{status:e.message==="FORBIDDEN"?403:401})}});
app.post("/api/admin/movies",async c=>{
  try{
    admin(c);

    const form=await c.req.parseBody();
    const title=String(form.title||"").trim();
    const category=String(form.category||"");

    if(!title||!["jr_translated","animation","anime"].includes(category)){
      return c.json({error:"Invalid movie data"},{status:400});
    }

    const poster=form.poster;
    const video=form.video;

    if(!(poster instanceof File)||poster.size===0){
      return c.json({error:"Movie poster is required."},{status:400});
    }

    if(!(video instanceof File)||video.size===0){
      return c.json({error:"Movie video is required."},{status:400});
    }

    const imageTypes=["image/jpeg","image/png","image/webp"];
    const videoTypes=["video/mp4","video/webm","video/ogg","video/x-matroska","application/x-matroska","application/octet-stream"];
    const uploadedVideoName=String(video.name||"").toLowerCase();
    const isMkv=uploadedVideoName.endsWith(".mkv");

    if(!imageTypes.includes(poster.type)){
      return c.json({error:"Poster must be JPG, PNG or WebP."},{status:400});
    }

    if(!videoTypes.includes(video.type) && !isMkv){
      return c.json({error:"Video must be MP4, WebM, OGG or MKV."},{status:400});
    }

    const id=crypto.randomBytes(12).toString("hex");

    const posterExt=poster.type==="image/png"?".png":poster.type==="image/webp"?".webp":".jpg";
    const videoExt=video.type==="video/webm"?".webm":video.type==="video/ogg"?".ogg":(video.type==="video/x-matroska"||video.type==="application/x-matroska"||String(video.name).toLowerCase().endsWith(".mkv"))?".mkv":".mp4";

    const posterName=id+posterExt;
    const videoName=id+videoExt;

    fs.writeFileSync(path.join(postersRoot,posterName),Buffer.from(await poster.arrayBuffer()));
    fs.writeFileSync(path.join(moviesRoot,videoName),Buffer.from(await video.arrayBuffer()));

    try{
      db.prepare("INSERT INTO movies(title,description,category,genre,poster,video_url,release_year,duration,rating,featured) VALUES(?,?,?,?,?,?,?,?,?,?)").run(
        title,
        String(form.description||""),
        category,
        String(form.genre||""),
        "/posters/"+posterName,
        videoName,
        Number(form.releaseYear)||null,
        Number(form.duration)||null,
        Number(form.rating)||0,
        String(form.featured)==="true"||String(form.featured)==="1"?1:0
      );
    }catch(e){
      try{fs.unlinkSync(path.join(postersRoot,posterName))}catch{}
      try{fs.unlinkSync(path.join(moviesRoot,videoName))}catch{}
      throw e;
    }

    return c.json({ok:true});
  }catch(e:any){
    return c.json({
      error:e.message==="FORBIDDEN"?"Forbidden":"Failed to add movie."
    },{status:e.message==="FORBIDDEN"?403:500});
  }
});

app.delete("/api/admin/movies/:id",c=>{try{
  admin(c);
  const id=Number(c.req.param("id"));
  const movie=db.prepare("SELECT poster,video_url as videoUrl FROM movies WHERE id=?").get(id) as any;
  if(!movie)return c.json({error:"Movie not found"},{status:404});
  db.prepare("DELETE FROM movies WHERE id=?").run(id);
  if(movie.poster&&String(movie.poster).startsWith("/posters/")){
    const posterFile=path.basename(String(movie.poster));
    try{fs.unlinkSync(path.join(postersRoot,posterFile))}catch{}
  }
  if(movie.videoUrl){
    const videoFile=path.basename(String(movie.videoUrl));
    try{fs.unlinkSync(path.join(moviesRoot,videoFile))}catch{}
  }
  return c.json({ok:true});
}catch(e:any){return c.json({error:e.message==="FORBIDDEN"?"Forbidden":"Unauthorized"},{status:e.message==="FORBIDDEN"?403:401})}});
app.post("/api/seed",c=>{const n=(db.prepare("SELECT COUNT(*) as n FROM movies").get() as any).n;if(n)return c.json({ok:true});const ins=db.prepare("INSERT INTO movies(title,description,category,genre,poster,video_url,release_year,duration,rating,featured) VALUES(?,?,?,?,?,?,?,?,?,?)");const p="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&h=1100&fit=crop";ins.run("TransFlix Demo: JR One","Demo movie entry. Replace it from Admin Dashboard.","jr_translated","Drama",p,"",2025,120,8.2,1);ins.run("TransFlix Animation","Demo animation entry. Replace it from Admin Dashboard.","animation","Adventure",p,"",2025,95,8.6,1);return c.json({ok:true})});
app.get("/api/series",c=>{
  const rows=db.prepare(`
    SELECT
      s.id,
      s.title,
      s.description,
      s.category,
      s.poster,
      s.release_year as releaseYear,
      s.featured,
      s.created_at as createdAt,
      COUNT(DISTINCT se.id) as seasonCount,
      COUNT(DISTINCT e.id) as episodeCount
    FROM series s
    LEFT JOIN seasons se ON se.series_id=s.id
    LEFT JOIN episodes e ON e.season_id=se.id
    GROUP BY s.id
    ORDER BY s.created_at DESC
  `).all();

  return c.json({series:rows});
});

app.get("/api/series/:id",c=>{
  const id=Number(c.req.param("id"));

  if(!Number.isInteger(id)||id<=0){
    return c.json({error:"Invalid series ID"},{status:400});
  }

  const series=db.prepare(`
    SELECT
      id,
      title,
      description,
      category,
      poster,
      release_year as releaseYear,
      featured
    FROM series
    WHERE id=?
  `).get(id) as any;

  if(!series){
    return c.json({error:"Series not found"},{status:404});
  }

  const seasons=db.prepare(`
    SELECT
      id,
      season_number as seasonNumber,
      title
    FROM seasons
    WHERE series_id=?
    ORDER BY season_number
  `).all(id) as any[];

  const episodes=db.prepare(`
    SELECT
      e.id,
      e.season_id as seasonId,
      e.episode_number as episodeNumber,
      e.title,
      e.description,
      e.duration,
      e.video_url as videoUrl
    FROM episodes e
    JOIN seasons s ON s.id=e.season_id
    WHERE s.series_id=?
    ORDER BY s.season_number,e.episode_number
  `).all(id) as any[];

  return c.json({
    series,
    seasons,
    episodes
  });
});

app.get("/api/episode/:id",c=>{
  const id=Number(c.req.param("id"));

  if(!Number.isInteger(id)||id<=0){
    return c.json({error:"Invalid episode ID"},{status:400});
  }

  const episode=db.prepare(`
    SELECT
      e.id,
      e.season_id as seasonId,
      e.episode_number as episodeNumber,
      e.title,
      e.description,
      e.duration,
      e.video_url as videoUrl
    FROM episodes e
    WHERE e.id=?
  `).get(id) as any;

  if(!episode){
    return c.json({error:"Episode not found"},{status:404});
  }

  const series=db.prepare(`
    SELECT
      s.id,
      s.title,
      s.description,
      s.poster
    FROM series s
    JOIN seasons se ON se.series_id=s.id
    JOIN episodes e ON e.season_id=se.id
    WHERE e.id=?
  `).get(id) as any;

  if(!series){
    return c.json({error:"Series not found"},{status:404});
  }

  const seasons=db.prepare(`
    SELECT
      id,
      season_number as seasonNumber,
      title
    FROM seasons
    WHERE series_id=?
    ORDER BY season_number
  `).all(series.id) as any[];

  const episodes=db.prepare(`
    SELECT
      e.id,
      e.season_id as seasonId,
      e.episode_number as episodeNumber,
      e.title,
      e.description,
      e.duration,
      e.video_url as videoUrl
    FROM episodes e
    JOIN seasons se ON se.id=e.season_id
    WHERE se.series_id=?
    ORDER BY se.season_number,e.episode_number
  `).all(series.id) as any[];

  return c.json({
    episode,
    series,
    seasons,
    episodes
  });
});

app.post("/api/admin/series",async c=>{
  try{
    admin(c);

    const form=await c.req.parseBody();

    const title=String(form.title||"").trim();
    const description=String(form.description||"").trim();
    const category=String(form.category||"").trim();
    const releaseYear=Number(form.releaseYear)||null;
    const featured=String(form.featured)==="true"?1:0;

    if(!title){
      return c.json({error:"Series title is required."},{status:400});
    }

    if(!category){
      return c.json({error:"Series category is required."},{status:400});
    }

    let posterUrl="";

    const poster=form.poster;

    if(poster instanceof File&&poster.size>0){
      const imageTypes=["image/jpeg","image/png","image/webp"];

      if(!imageTypes.includes(poster.type)){
        return c.json({error:"Poster must be JPG, PNG, or WEBP."},{status:400});
      }

      const ext=poster.type==="image/png"
        ?".png"
        :poster.type==="image/webp"
        ?".webp"
        :".jpg";

      const filename=`series-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;

      const root=path.join(uploadRoot,"series-posters");
      fs.mkdirSync(root,{recursive:true});

      fs.writeFileSync(
        path.join(root,filename),
        Buffer.from(await poster.arrayBuffer())
      );

      posterUrl=`/series-posters/${filename}`;
    }

    const result=db.prepare(`
      INSERT INTO series(
        title,
        description,
        category,
        poster,
        release_year,
        featured
      )
      VALUES(?,?,?,?,?,?)
    `).run(
      title,
      description,
      category,
      posterUrl,
      releaseYear,
      featured
    );

    return c.json({
      ok:true,
      seriesId:Number(result.lastInsertRowid)
    });
  }catch(e:any){
    return c.json({
      error:e.message||"Failed to create series."
    },{
      status:e.message==="FORBIDDEN"?403:500
    });
  }
});

app.post("/api/admin/series/:seriesId/seasons",async c=>{
  try{
    admin(c);

    const seriesId=Number(c.req.param("seriesId"));
    const b=await body(c);

    const seasonNumber=Number(b.seasonNumber);
    const title=String(b.title||"").trim();

    if(!Number.isInteger(seriesId)||seriesId<=0){
      return c.json({error:"Invalid series ID"},{status:400});
    }

    if(!Number.isInteger(seasonNumber)||seasonNumber<=0){
      return c.json({error:"Invalid season number"},{status:400});
    }

    const series=db.prepare(
      "SELECT id FROM series WHERE id=?"
    ).get(seriesId);

    if(!series){
      return c.json({error:"Series not found"},{status:404});
    }

    try{
      const result=db.prepare(`
        INSERT INTO seasons(series_id,season_number,title)
        VALUES(?,?,?)
      `).run(
        seriesId,
        seasonNumber,
        title||`Season ${seasonNumber}`
      );

      return c.json({
        ok:true,
        seasonId:Number(result.lastInsertRowid)
      });
    }catch{
      return c.json({
        error:"That season already exists."
      },{status:409});
    }
  }catch(e:any){
    return c.json({
      error:e.message==="FORBIDDEN"?"Forbidden":"Failed to create season."
    },{
      status:e.message==="FORBIDDEN"?403:500
    });
  }
});

app.post("/api/admin/seasons/:seasonId/episodes",async c=>{
  try{
    admin(c);

    const seasonId=Number(c.req.param("seasonId"));

    if(!Number.isInteger(seasonId)||seasonId<=0){
      return c.json({error:"Invalid season ID"},{status:400});
    }

    const season=db.prepare(`
      SELECT id FROM seasons WHERE id=?
    `).get(seasonId);

    if(!season){
      return c.json({error:"Season not found"},{status:404});
    }

    const form=await c.req.parseBody();

    const episodeNumber=Number(form.episodeNumber);
    const title=String(form.title||"").trim();
    const description=String(form.description||"").trim();
    const duration=Number(form.duration)||0;

    if(!Number.isInteger(episodeNumber)||episodeNumber<=0){
      return c.json({error:"Invalid episode number."},{status:400});
    }

    if(!title){
      return c.json({error:"Episode title is required."},{status:400});
    }

    const video=form.video;

    if(!(video instanceof File)||video.size===0){
      return c.json({error:"Episode video is required."},{status:400});
    }

    const videoTypes=[
      "video/mp4",
      "video/webm",
      "video/ogg"
    ];

    if(!videoTypes.includes(video.type)){
      return c.json({
        error:"Episode video must be MP4, WEBM, or OGG."
      },{status:400});
    }

    const ext=video.type==="video/webm"
      ?".webm"
      :video.type==="video/ogg"
      ?".ogg"
      :".mp4";

    const filename=
      `episode-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;

    const root=path.join(uploadRoot,"episodes");
    fs.mkdirSync(root,{recursive:true});

    fs.writeFileSync(
      path.join(root,filename),
      Buffer.from(await video.arrayBuffer())
    );

    try{
      const result=db.prepare(`
        INSERT INTO episodes(
          season_id,
          episode_number,
          title,
          description,
          video_url,
          duration
        )
        VALUES(?,?,?,?,?,?)
      `).run(
        seasonId,
        episodeNumber,
        title,
        description,
        `/episodes/${filename}`,
        duration
      );

      return c.json({
        ok:true,
        episodeId:Number(result.lastInsertRowid)
      });
    }catch{
      try{
        fs.unlinkSync(path.join(root,filename));
      }catch{}

      return c.json({
        error:"That episode already exists."
      },{status:409});
    }
  }catch(e:any){
    return c.json({
      error:e.message==="FORBIDDEN"?"Forbidden":"Failed to create episode."
    },{
      status:e.message==="FORBIDDEN"?403:500
    });
  }
});


app.delete("/api/admin/episodes/:id",c=>{
  try{
    admin(c);

    const id=Number(c.req.param("id"));

    if(!Number.isInteger(id)||id<=0){
      return c.json({error:"Invalid episode ID"},{status:400});
    }

    const episode=db.prepare(
      "SELECT video_url as videoUrl FROM episodes WHERE id=?"
    ).get(id) as any;

    if(!episode){
      return c.json({error:"Episode not found"},{status:404});
    }

    db.prepare("DELETE FROM episodes WHERE id=?").run(id);

    if(episode.videoUrl){
      const filename=path.basename(String(episode.videoUrl));
      try{
        fs.unlinkSync(
          path.join(uploadRoot,"episodes",filename)
        );
      }catch{}
    }

    return c.json({ok:true});
  }catch(e:any){
    return c.json(
      {error:e.message==="FORBIDDEN"?"Forbidden":e.message||"Failed to delete episode."},
      {status:e.message==="FORBIDDEN"?403:500}
    );
  }
});

app.delete("/api/admin/seasons/:id",c=>{
  try{
    admin(c);

    const id=Number(c.req.param("id"));

    if(!Number.isInteger(id)||id<=0){
      return c.json({error:"Invalid season ID"},{status:400});
    }

    const season=db.prepare(
      "SELECT id FROM seasons WHERE id=?"
    ).get(id);

    if(!season){
      return c.json({error:"Season not found"},{status:404});
    }

    const episodes=db.prepare(
      "SELECT video_url as videoUrl FROM episodes WHERE season_id=?"
    ).all(id) as any[];

    const tx=db.transaction(()=>{
      db.prepare(
        "DELETE FROM episodes WHERE season_id=?"
      ).run(id);

      db.prepare(
        "DELETE FROM seasons WHERE id=?"
      ).run(id);
    });

    tx();

    for(const episode of episodes){
      if(episode.videoUrl){
        const filename=path.basename(
          String(episode.videoUrl)
        );

        try{
          fs.unlinkSync(
            path.join(uploadRoot,"episodes",filename)
          );
        }catch{}
      }
    }

    return c.json({ok:true});
  }catch(e:any){
    return c.json(
      {error:e.message==="FORBIDDEN"?"Forbidden":e.message||"Failed to delete season."},
      {status:e.message==="FORBIDDEN"?403:500}
    );
  }
});

app.delete("/api/admin/series/:id",c=>{
  try{
    admin(c);

    const id=Number(c.req.param("id"));

    if(!Number.isInteger(id)||id<=0){
      return c.json({error:"Invalid series ID"},{status:400});
    }

    const series=db.prepare(
      "SELECT id,poster FROM series WHERE id=?"
    ).get(id) as any;

    if(!series){
      return c.json({error:"Series not found"},{status:404});
    }

    const episodes=db.prepare(`
      SELECT e.video_url as videoUrl
      FROM episodes e
      JOIN seasons s ON s.id=e.season_id
      WHERE s.series_id=?
    `).all(id) as any[];

    const tx=db.transaction(()=>{
      db.prepare(`
        DELETE FROM episodes
        WHERE season_id IN (
          SELECT id FROM seasons WHERE series_id=?
        )
      `).run(id);

      db.prepare(
        "DELETE FROM seasons WHERE series_id=?"
      ).run(id);

      db.prepare(
        "DELETE FROM series WHERE id=?"
      ).run(id);
    });

    tx();

    for(const episode of episodes){
      if(episode.videoUrl){
        const filename=path.basename(
          String(episode.videoUrl)
        );

        try{
          fs.unlinkSync(
            path.join(uploadRoot,"episodes",filename)
          );
        }catch{}
      }
    }

    if(series.poster){
      const filename=path.basename(
        String(series.poster)
      );

      try{
        fs.unlinkSync(
          path.join(uploadRoot,"series-posters",filename)
        );
      }catch{}
    }

    return c.json({ok:true});
  }catch(e:any){
    return c.json(
      {error:e.message==="FORBIDDEN"?"Forbidden":e.message||"Failed to delete series."},
      {status:e.message==="FORBIDDEN"?403:500}
    );
  }
});

app.get("/media/:id", async c => {
  const id = Number(c.req.param("id"));

  if (!Number.isInteger(id) || id <= 0) {
    return c.text("Video not found", 404);
  }

  const movie = db.prepare(
    "SELECT video_url as videoUrl FROM movies WHERE id=?"
  ).get(id) as any;

  if (!movie || !movie.videoUrl) {
    return c.text("Video not found", 404);
  }

  const filename = path.basename(String(movie.videoUrl));

  if (
    filename !== String(movie.videoUrl) ||
    !/\.(mp4|webm|ogg|mkv)$/i.test(filename)
  ) {
    return c.text("Video not found", 404);
  }

  const mediaDir = path.resolve(moviesRoot);
  const filePath = path.resolve(mediaDir, filename);

  if (
    !filePath.startsWith(mediaDir + path.sep) ||
    !fs.existsSync(filePath)
  ) {
    return c.text("Video file not found", 404);
  }

  const stat = fs.statSync(filePath);
  const size = stat.size;

  const ext = path.extname(filePath).toLowerCase();
  const types: Record<string, string> = {
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".ogg": "video/ogg",
    ".mkv": "video/x-matroska",
  };

  const range = c.req.header("Range");

  if (!range) {
    return new Response(fs.createReadStream(filePath) as any, {
      status: 200,
      headers: {
        "Content-Type": types[ext] || "application/octet-stream",
        "Content-Length": String(size),
        "Accept-Ranges": "bytes",
        "Content-Disposition": "inline"
      }
    });
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(range);

  if (!match) {
    return c.body(null, 416, {
      "Content-Range": `bytes */${size}`
    });
  }

  let startByte = match[1] ? Number(match[1]) : 0;
  let endByte = match[2] ? Number(match[2]) : size - 1;

  if (!match[1] && match[2]) {
    const requested = Number(match[2]);
    startByte = Math.max(size - requested, 0);
    endByte = size - 1;
  }

  if (
    !Number.isInteger(startByte) ||
    !Number.isInteger(endByte) ||
    startByte < 0 ||
    endByte >= size ||
    startByte > endByte
  ) {
    return c.body(null, 416, {
      "Content-Range": `bytes */${size}`
    });
  }

  const chunkSize = endByte - startByte + 1;

  const stream = fs.createReadStream(filePath, {
    start: startByte,
    end: endByte
  });

  return new Response(stream as any, {
    status: 206,
    headers: {
      "Content-Type": types[ext] || "application/octet-stream",
      "Content-Length": String(chunkSize),
      "Content-Range": `bytes ${startByte}-${endByte}/${size}`,
      "Accept-Ranges": "bytes",
      "Content-Disposition": "inline"
    }
  });
});

app.get("/series-posters/:filename",async c=>{
  const filename=path.basename(c.req.param("filename"));
  const root=path.resolve(uploadRoot,"series-posters");
  const filePath=path.resolve(root,filename);

  if(!filePath.startsWith(root+path.sep)||!fs.existsSync(filePath)){
    return c.text("Series poster not found",404);
  }

  const ext=path.extname(filename).toLowerCase();
  const types:any={
    ".jpg":"image/jpeg",
    ".jpeg":"image/jpeg",
    ".png":"image/png",
    ".webp":"image/webp",
    ".gif":"image/gif"
  };

  return new Response(fs.readFileSync(filePath),{
    headers:{
      "Content-Type":types[ext]||"application/octet-stream",
      "Cache-Control":"public, max-age=3600"
    }
  });
});

app.get("/posters/:filename",async c=>{
  const filename=path.basename(c.req.param("filename"));

  if(filename!==c.req.param("filename")){
    return c.text("Poster not found",404);
  }

  const movie=db.prepare(
    "SELECT poster FROM movies WHERE poster=?"
  ).get("/posters/"+filename) as any;

  if(!movie)return c.text("Poster not found",404);

  const filePath=path.resolve(postersRoot,filename);

  if(!filePath.startsWith(path.resolve(postersRoot)+path.sep)||!fs.existsSync(filePath)){
    return c.text("Poster not found",404);
  }

  const ext=path.extname(filePath).toLowerCase();
  const types:Record<string,string>={
    ".jpg":"image/jpeg",
    ".jpeg":"image/jpeg",
    ".png":"image/png",
    ".webp":"image/webp"
  };

  return new Response(fs.readFileSync(filePath),{
    headers:{"Content-Type":types[ext]||"application/octet-stream"}
  });
});


app.get("/episode-media/:id", async c => {
  const id = Number(c.req.param("id"));

  if (!Number.isInteger(id) || id <= 0) {
    return c.text("Episode video not found", 404);
  }

  const episode = db.prepare(
    "SELECT video_url as videoUrl FROM episodes WHERE id=?"
  ).get(id) as any;

  if (!episode || !episode.videoUrl) {
    return c.text("Episode video not found", 404);
  }

  const filename = path.basename(String(episode.videoUrl));

  if (
    !/^episode-[A-Za-z0-9_-]+\.(mp4|webm|ogg|mkv)$/i.test(filename)
  ) {
    return c.text("Episode video not found", 404);
  }

  const mediaDir = path.resolve(uploadRoot, "episodes");
  const filePath = path.resolve(mediaDir, filename);

  if (
    !filePath.startsWith(mediaDir + path.sep) ||
    !fs.existsSync(filePath)
  ) {
    return c.text("Episode video file not found", 404);
  }

  const stat = fs.statSync(filePath);
  const size = stat.size;

  const ext = path.extname(filePath).toLowerCase();

  const types: Record<string,string> = {
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".ogg": "video/ogg",
    ".mkv": "video/x-matroska",
  };

  const range = c.req.header("Range");

  if (!range) {
    return new Response(fs.createReadStream(filePath) as any, {
      status: 200,
      headers: {
        "Content-Type": types[ext] || "application/octet-stream",
        "Content-Length": String(size),
        "Accept-Ranges": "bytes",
        "Content-Disposition": "inline"
      }
    });
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(range);

  if (!match) {
    return c.body(null, 416, {
      "Content-Range": `bytes */${size}`
    });
  }

  let startByte = match[1] ? Number(match[1]) : 0;
  let endByte = match[2] ? Number(match[2]) : size - 1;

  if (!match[1] && match[2]) {
    const requested = Number(match[2]);
    startByte = Math.max(size - requested, 0);
    endByte = size - 1;
  }

  if (
    !Number.isInteger(startByte) ||
    !Number.isInteger(endByte) ||
    startByte < 0 ||
    endByte >= size ||
    startByte > endByte
  ) {
    return c.body(null, 416, {
      "Content-Range": `bytes */${size}`
    });
  }

  const chunkSize = endByte - startByte + 1;

  const stream = fs.createReadStream(filePath, {
    start: startByte,
    end: endByte
  });

  return new Response(stream as any, {
    status: 206,
    headers: {
      "Content-Type": types[ext] || "application/octet-stream",
      "Content-Length": String(chunkSize),
      "Content-Range": `bytes ${startByte}-${endByte}/${size}`,
      "Accept-Ranges": "bytes",
      "Content-Disposition": "inline"
    }
  });
});

const port = Number(process.env.PORT || 3000);

app.get("/assets/*", async (c) => {
  const requested = c.req.path.replace(/^\/assets\//, "");
  const filePath = path.resolve("dist/assets", requested);

  if (!fs.existsSync(filePath)) {
    return c.text("Asset not found", 404);
  }

  const ext = path.extname(filePath);
  const types: Record<string, string> = {
    ".js": "application/javascript",
    ".css": "text/css"
  };

  return new Response(fs.readFileSync(filePath), {
    headers: { "Content-Type": types[ext] || "application/octet-stream" }
  });
});

app.get("*", async (c) => {
  const indexPath = path.resolve("dist/index.html");

  if (!fs.existsSync(indexPath)) {
    return c.text("Frontend not built. Run npm run build first.", 500);
  }

  return c.html(fs.readFileSync(indexPath, "utf8"));
});

console.log(`TransFlixNAM server: http://localhost:${port}`);
serve({ fetch: app.fetch, port });
