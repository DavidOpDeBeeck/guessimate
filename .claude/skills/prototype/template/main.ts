// Takes the place of the app's own main.ts: the frame, and in each of its panes the app itself.
import {startFrame} from './prototype/frame';
import {startPane} from './prototype/pane';

(window.name === 'pane' ? startPane : startFrame)();
