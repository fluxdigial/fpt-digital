import type { Env } from './types';
import { json } from './lib/http';
import { getSession, SESSION_COOKIE } from './auth/session';
import { handleLogin, handleChangePassword } from './routes/auth';
import { getMe, updateProfile } from './routes/profile';
import { read, write } from './routes/state';
import { listUsers, createUser, updateUser, deleteUser } from './routes/users';

export default {
  async fetch(req, env): Promise<Response> {
    const { pathname } = new URL(req.url);

    if (pathname === '/api/login' && req.method === 'POST') return handleLogin(req, env);
    if (pathname === '/api/logout' && req.method === 'POST') {
      return json({ ok: true }, 200, {
        'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
      });
    }

    // Public login page; application files and APIs require a signed session.
    if ((pathname === '/login' || pathname === '/login.html') && req.method === 'GET') {
      return env.ASSETS.fetch(new Request(new URL('/login.html', req.url), { method: 'GET', headers: req.headers }));
    }

    const session = await getSession(req, env);
    if (!session) {
      if (pathname.startsWith('/api/')) return json({ error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' }, 401);
      return Response.redirect(new URL('/login', req.url), 302);
    }

    if (pathname === '/api/me' && req.method === 'GET') return getMe(env, session);
    if (pathname === '/api/profile' && req.method === 'POST') return updateProfile(req, env, session);
    if (pathname === '/api/change-password' && req.method === 'POST') return handleChangePassword(req, env, session);
    if (pathname === '/api/state' && req.method === 'GET') return read(env, session.role);
    if (pathname === '/api/sync' && req.method === 'POST') return write(req, env, session);
    if (pathname === '/api/users' && req.method === 'GET') return listUsers(env, session);
    if (pathname === '/api/users' && req.method === 'POST') return createUser(req, env, session);
    if (pathname === '/api/users/update' && req.method === 'POST') return updateUser(req, env, session);
    if (pathname === '/api/users/delete' && req.method === 'POST') return deleteUser(req, env, session);
    if (pathname.startsWith('/api/')) return json({ error: 'Không tìm thấy' }, 404);
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
