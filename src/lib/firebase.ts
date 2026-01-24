import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyDu6EjTMcY4w34MdB-0ZAd8UY0g2Enn2Xg",
  authDomain: "studio-4085586342-b0a88.firebaseapp.com",
  projectId: "studio-4085586342-b0a88",
  storageBucket: "studio-4085586342-b0a88.appspot.com",
  messagingSenderId: "82115685177",
  appId: "1:82115685177:web:b56dd5c96c9f52276d56e8",
  databaseURL: "https://studio-4085586342-b0a88-default-rtdb.firebaseio.com"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

const auth = getAuth(app);
const db = getDatabase(app);
const storage = getStorage(app);

export { app, auth, db, storage };
