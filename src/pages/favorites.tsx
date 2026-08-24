import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Heart, Play, Trash2 } from "lucide-react";
import Navbar from "../components/Navbar";

export default function FavoritesPage() {
  const [, loc] = useLocation();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/favorites", {
      credentials: "include"
    })
      .then(async (r) => {
        if (r.status === 401) {
          loc("/login");
          return;
        }

        const data = await r.json();
        setItems(data.favorites || []);
      })
      .catch(() => {
        setItems([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [loc]);

  const removeFavorite = async (movieId: number) => {
    const r = await fetch(`/api/favorites/${movieId}`, {
      method: "DELETE",
      credentials: "include"
    });

    if (!r.ok) {
      alert("Could not remove from Favorites.");
      return;
    }

    setItems((current) =>
      current.filter((item) => item.movie.id !== movieId)
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 pt-24 pb-16">
        <div className="flex items-center gap-3 mb-8">
          <Heart fill="#E50914" style={{ color: "#E50914" }} />
          <h1 className="text-2xl font-bold">My Favorites</h1>
        </div>

        {!items.length ? (
          <div className="text-center py-24 text-gray-500">
            Your favorites list is empty.
          </div>
        ) : (
          <div className="saved-movie-grid">
            {items.map((item) => (
              <div
                key={item.id}
                className="saved-movie-card"
              >
                <div className="saved-movie-poster">
                  <img
                    src={item.movie.poster}
                    alt={item.movie.title}
                  />
                </div>

                <div className="saved-movie-info">
                  <p className="saved-movie-title">
                    {item.movie.title}
                  </p>

                  <div className="saved-movie-actions">
                    <button
                      onClick={() => loc(`/watch/${item.movie.id}`)}
                      className="btn-red px-3 py-1 rounded"
                      title="Watch"
                    >
                      <Play size={14} fill="white" />
                    </button>

                    <button
                      onClick={() => removeFavorite(item.movie.id)}
                      className="glass px-3 py-1 rounded text-white"
                      title="Remove from Favorites"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
