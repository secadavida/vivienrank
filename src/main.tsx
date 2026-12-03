import { render } from 'preact';
import { App } from './App';
import './styles/tokens.css';
import './styles/reset.css';
import 'maplibre-gl/dist/maplibre-gl.css';

render(<App />, document.getElementById('root')!);
