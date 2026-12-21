import { dataRoot } from "./config.js";

const requests = new Map();

export function loadData(name) {
  if (!requests.has(name)) {
    const request = fetch(new URL(name + ".json", dataRoot))
      .then(response => {
        if (!response.ok) throw new Error(`Cannot load ${name}: ${response.status}`);
        return response.json();
      })
      .catch(error => {
        requests.delete(name);
        throw error;
      });
    requests.set(name, request);
  }
  return requests.get(name);
}
