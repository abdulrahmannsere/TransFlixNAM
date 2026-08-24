import { Route, Switch, Redirect } from "wouter";
import Index from "./pages/index";
import LoginPage from "./pages/login";
import HomePage from "./pages/home";
import MoviePage from "./pages/movie";
import SeriesPage from "./pages/series";
import WatchPage from "./pages/watch";

import WatchSeriesPage from "./pages/watch-series";
import WatchlistPage from "./pages/watchlist";
import FavoritesPage from "./pages/favorites";
import AdminPage from "./pages/admin";

export default function App() {
  return (
    <Switch>
      <Route path="/" component={Index} />
      <Route path="/login" component={LoginPage} />
      <Route path="/home" component={HomePage} />
      <Route path="/movie/:id" component={MoviePage} />
      <Route path="/series/:id" component={SeriesPage} />
      <Route path="/watch/:id" component={WatchPage} />
      
      <Route path="/watch-series/:id" component={WatchSeriesPage} />
      <Route path="/watchlist" component={WatchlistPage} />
      <Route path="/favorites" component={FavoritesPage} />
      <Route path="/admin" component={AdminPage} />
      <Route><Redirect to="/" /></Route>
    </Switch>
  );
}
