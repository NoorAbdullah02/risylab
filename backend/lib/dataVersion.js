let version = 0;

export function bumpDataVersion() {
  version += 1;
  return version;
}

export function getDataVersion() {
  return version;
}
