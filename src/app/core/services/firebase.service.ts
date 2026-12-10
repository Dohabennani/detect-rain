import { Injectable } from "@angular/core";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, Auth } from "firebase/auth";
import {
  getDatabase,
  connectDatabaseEmulator,
  Database,
} from "firebase/database";
import { environment } from "../../../environments/environment";
@Injectable({ providedIn: "root" })
export class FirebaseService {
  readonly missing = environment.missing;
  readonly ready = this.missing.length === 0;
  readonly auth: Auth | null;
  readonly db: Database | null;
  constructor() {
    if (!this.ready) {
      this.auth = null;
      this.db = null;
      return;
    }
    const app = initializeApp(environment.firebase);
    this.auth = getAuth(app);
    this.db = getDatabase(app);
    if (environment.emulators && !environment.production) {
      connectAuthEmulator(this.auth, "http://127.0.0.1:9099", {
        disableWarnings: true,
      });
      connectDatabaseEmulator(this.db, "127.0.0.1", 9000);
    }
  }
}
