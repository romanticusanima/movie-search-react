import { useState } from "react";
import "./App.css";
import type { Movie, OMDbResponse, MovieDetails, OMDbDetailsResponse } from "./types";

const API_URL = "https://www.omdbapi.com/";

const PRESET_QUERIES = [
  "",
  "Inception",
  "The Matrix",
  "Interstellar",
  "Lord of the Rings",
  "Harry Potter",
];

function App() {
  const [query, setQuery] = useState<string>("");
  const [preset, setPreset] = useState<string>("");
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<MovieDetails | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");

  const apiKey = import.meta.env.VITE_OMDB_API_KEY;

  const searchMovies = async (term: string) => {
    if (!apiKey) {
      setError("Missing API key. Add VITE_OMDB_API_KEY in .env.");
      return;
    }

    setLoading(true);
    setError("");
    setMovies([]);

    try {
      const url = `${API_URL}?apikey=${apiKey}&s=${encodeURIComponent(
        term
      )}&type=movie`;

      const res = await fetch(url);
      const data: OMDbResponse = await res.json();

      if (data.Response === "False") {
        setError(data.Error ?? "No movies found.");
      } else {
        setMovies(data.Search ?? []);
      }
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmed = query.trim();
    if (!trimmed) {
      // no text → nothing to search
      return;
    }

    await searchMovies(trimmed);

    setPreset("");
  };

  const handlePresetChange = async (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const value = e.target.value;
    setPreset(value);

    if (!value) return; // user selected placeholder

    // sync input with preset
    setQuery(value);

    // trigger search immediately for the preset
    await searchMovies(value);
  };

  const openMovieModal = async (imdbID: string) => {
    if (!apiKey) {
      setModalError("Missing API key. Add VITE_OMDB_API_KEY in .env.");
      return;
    }

    setIsModalOpen(true);
    setModalLoading(true);
    setModalError("");
    setSelectedMovie(null);

    try {
      const url = `${API_URL}?apikey=${apiKey}&i=${imdbID}&plot=full`;
      const res = await fetch(url);
      const data: OMDbDetailsResponse = await res.json();

      if (data.Response === "False") {
        setModalError(data.Error ?? "Failed to load movie details.");
      } else {
        setSelectedMovie(data);
      }
    } catch {
      setModalError("Something went wrong while loading details.");
    } finally {
      setModalLoading(false);
    }
  };

  const closeMovieModal = () => {
    setIsModalOpen(false);
    setSelectedMovie(null);
    setModalError("");
  };


  return (
    <div className="app">
      <h1>Movie Search</h1>

      <form onSubmit={handleSearch} className="search-form">
        <select value={preset} onChange={handlePresetChange}>
          <option value="">Choose preset…</option>
          {PRESET_QUERIES.filter((p) => p !== "").map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Search movies..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <button type="submit" disabled={loading}>
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      <div className="movies-grid">
        {movies.map((movie) => (
          <MovieCard key={movie.imdbID} movie={movie} onOpen={() => openMovieModal(movie.imdbID)} />
        ))}
      </div>

      {!loading && !error && movies.length === 0 && (
        <p className="hint">Start by searching for a movie ✨</p>
      )}


      {isModalOpen && (
        <div className="modal-backdrop" onClick={closeMovieModal}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()} // don’t close when clicking inside
          >
            <div className="modal-header">
              <h2>
                {selectedMovie ? selectedMovie.Title : "Loading movie..."}
              </h2>
              <button className="modal-close" onClick={closeMovieModal}>
                ✕
              </button>
            </div>

            {modalLoading && <p className="modal-status">Loading...</p>}

            {modalError && !modalLoading && (
              <p className="modal-status error">{modalError}</p>
            )}

            {selectedMovie && !modalLoading && !modalError && (
              <div className="modal-content">
                <div className="modal-poster">
                  <img
                    src={
                      selectedMovie.Poster && selectedMovie.Poster !== "N/A"
                        ? selectedMovie.Poster
                        : "https://via.placeholder.com/400x600?text=No+Image"
                    }
                    alt={selectedMovie.Title}
                  />
                </div>

                <div className="modal-details">
                  <p className="modal-meta">
                    {selectedMovie.Year} • {selectedMovie.Runtime} •{" "}
                    {selectedMovie.Rated}
                  </p>
                  <p className="modal-genre">{selectedMovie.Genre}</p>

                  <p className="modal-plot">{selectedMovie.Plot}</p>

                  <p>
                    <strong>Actors:</strong> {selectedMovie.Actors}
                  </p>
                  <p>
                    <strong>Director:</strong> {selectedMovie.Director}
                  </p>
                  <p>
                    <strong>Writer:</strong> {selectedMovie.Writer}
                  </p>

                  <p className="modal-rating">
                    ⭐ IMDb rating: {selectedMovie.imdbRating}
                  </p>

                  <a
                    className="modal-imdb-link"
                    href={`https://www.imdb.com/title/${selectedMovie.imdbID}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View on IMDb
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const MovieCard = ({ movie, onOpen }: { movie: Movie; onOpen: () => void }) => {
  const poster =
    movie.Poster && movie.Poster !== "N/A"
      ? movie.Poster
      : "https://via.placeholder.com/300x445?text=No+Image";

  return (
    <div className="movie-card">
      <img src={poster} alt={movie.Title} />
      <div className="movie-info">
        <div className="movie-header">
          <h2>{movie.Title}</h2>
          <p>({movie.Year})</p>
        </div>
        <div className="movie-actions">
          <button className="modal-btn" onClick={onOpen}>More Info</button>
          <a
            className="badge"
            href={`https://www.imdb.com/title/${movie.imdbID}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            Go To Page
          </a>
        </div>
      </div>
    </div>
  );
};

export default App;
