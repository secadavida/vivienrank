import { Route, Switch } from 'wouter';
import { AnalizarPage } from './pages/analizar/AnalizarPage';
import { FichaPage } from './pages/ficha/FichaPage';
import { RankingPage } from './pages/ranking/RankingPage';

export function App() {
  return (
    <Switch>
      <Route path="/" component={AnalizarPage} />
      <Route path="/ficha" component={FichaPage} />
      <Route path="/ranking" component={RankingPage} />
      <Route>404 · <a href="/">Volver</a></Route>
    </Switch>
  );
}
