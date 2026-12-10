import { generated } from "./firebase.generated";
export const environment = {
  ...generated,
  production: true,
  simulation: false,
  emulators: false,
};
