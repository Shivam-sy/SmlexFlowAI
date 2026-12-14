/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// SHARED database: this app now uses the SAME Firebase project as the
// Startup Movers Compliance Engine, so it can read the live master client
// list. This app's own data lives in cs_* collections to avoid collisions.
const firebaseConfig = {
  apiKey: "AIzaSyCNz2ksVV0pTYsHJX1cTRmes-TVPSRnazk",
  authDomain: "gen-lang-client-0002888744.firebaseapp.com",
  projectId: "gen-lang-client-0002888744",
  storageBucket: "gen-lang-client-0002888744.firebasestorage.app",
  messagingSenderId: "43572476357",
  appId: "1:43572476357:web:57074c9628a1e3fb69f3ac"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app); // (default) database of the shared project
export const googleProvider = new GoogleAuthProvider();