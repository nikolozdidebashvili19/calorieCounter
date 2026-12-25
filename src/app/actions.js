'use server';
import { AuthError } from 'next-auth';
import { signIn, signOut } from '@/auth';

export async function login(_prev, form) {
  try { await signIn('credentials', { email: form.get('email'), password: form.get('password'), redirectTo: '/home' }); } catch (e) {
    if (e instanceof AuthError) return { email: form.get('email'), error: e.code === 'rate_limited' ? 'Too many attempts. Wait 15 minutes and try again.' : e.type === 'CredentialsSignin' ? 'That email and password don’t match. Check both and try again.' : 'We couldn’t sign you in right now. Please try again.' };
    throw e; // redirects are thrown
  }
}
export async function google() { await signIn('google', { redirectTo: '/home' }); }
export async function logout() { await signOut({ redirectTo: '/login' }); }
