import { Injectable, inject, signal } from '@angular/core';
import { FirebaseService } from './firebase.service';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  User 
} from 'firebase/auth';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private fb = inject(FirebaseService);
  private router = inject(Router);
  
  // Expose current user state as an Angular signal
  public currentUser = signal<User | null>(null);
  public loading = signal<boolean>(true);

  constructor() {
    onAuthStateChanged(this.fb.auth, (user) => {
      this.currentUser.set(user);
      this.loading.set(false);
    });
  }

  async login(email: string, pass: string) {
    this.loading.set(true);
    try {
      const res = await signInWithEmailAndPassword(this.fb.auth, email, pass);
      this.router.navigate(['/']);
      return res;
    } finally {
      this.loading.set(false);
    }
  }

  async register(email: string, pass: string) {
    this.loading.set(true);
    try {
      const res = await createUserWithEmailAndPassword(this.fb.auth, email, pass);
      this.router.navigate(['/']);
      return res;
    } finally {
      this.loading.set(false);
    }
  }

  async logout() {
    this.loading.set(true);
    try {
      await signOut(this.fb.auth);
      this.router.navigate(['/login']);
    } finally {
      this.loading.set(false);
    }
  }

  async sendPasswordReset(email: string) {
    return sendPasswordResetEmail(this.fb.auth, email);
  }

  async getIdToken(): Promise<string | null> {
    const user = this.fb.auth.currentUser;
    if (!user) return null;
    return user.getIdToken();
  }

  isAuthenticated(): boolean {
    return this.currentUser() !== null;
  }
}
