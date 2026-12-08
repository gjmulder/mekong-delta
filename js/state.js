// Shared state. Assets stream in after the scene is built: every texture and
// model starts as a cheap stand-in and is swapped in place when its file arrives.
export const assets = { tex: {}, models: {} };

const users = new Map();
// Register a mesh (or InstancedMesh) that shows model `name`; it is upgraded on load.
export function useModel(name, mesh) {
  if (!users.has(name)) users.set(name, []);
  users.get(name).push(mesh);
  return mesh;
}
export function modelUsers(name) { return users.get(name) || []; }
