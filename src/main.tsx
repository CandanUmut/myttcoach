import { render } from 'preact';
import './design/fonts';
import './design/tokens.css';
import './design/base.css';
import './ui/app.css';
import './ui/tools.css';
import { App } from './ui/App';
import { init } from './ui/state';

render(<App />, document.getElementById('app')!);
void init();
