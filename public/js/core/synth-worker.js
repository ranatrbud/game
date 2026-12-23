import { render } from './synth.js';

onmessage = ({ data: names }) => {
  for (const name of names) {
    const data = render(name);
    postMessage({ name, data }, [data.buffer]);
  }
  postMessage({});
};
