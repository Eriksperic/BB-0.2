// Paints the textures it is asked for, off the main thread, several of these at once. See paintTextures() in textures.js.
import { PAINTERS } from './painters.js';

onmessage = ({ data: name }) => {
  const { width, height, data } = PAINTERS[name]();
  postMessage({ name, width, height, data }, [data.buffer]);
};
