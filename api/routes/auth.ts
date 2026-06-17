import { Router, type Request, type Response } from 'express';

const router = Router();

type MockUser = {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'designer' | 'reviewer' | 'guest';
  password?: string;
  createdAt: string;
};

const users: MockUser[] = [
  {
    id: '1',
    name: '张三',
    email: 'zhangsan@example.com',
    role: 'admin',
    password: '123456',
    createdAt: '2024-06-01T00:00:00.000Z',
  },
  {
    id: '2',
    name: '李四',
    email: 'lisi@example.com',
    role: 'designer',
    password: '123456',
    createdAt: '2024-06-02T00:00:00.000Z',
  },
  {
    id: '3',
    name: '王五',
    email: 'wangwu@example.com',
    role: 'reviewer',
    password: '123456',
    createdAt: '2024-06-03T00:00:00.000Z',
  },
];

const sessions = new Map<string, { userId: string; createdAt: number }>();

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const genToken = () =>
  'tk_' +
  Date.now().toString(36) +
  '_' +
  Math.random().toString(36).slice(2, 10);

const maskUser = (u: MockUser) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  createdAt: u.createdAt,
});

const parseToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) return authHeader.slice(7);
  return null;
};

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password, role } = req.body || {};

    if (!email || typeof email !== 'string') {
      res.status(400).json({
        success: false,
        message: '邮箱不能为空',
      });
      return;
    }
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      res.status(400).json({
        success: false,
        message: '用户名不能为空',
      });
      return;
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({
        success: false,
        message: '密码长度至少 6 位',
      });
      return;
    }
    if (role && !['admin', 'designer', 'reviewer', 'guest'].includes(role)) {
      res.status(400).json({
        success: false,
        message: '角色参数不合法',
      });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const exists = users.find((u) => u.email === normalizedEmail);
    if (exists) {
      res.status(409).json({
        success: false,
        message: '该邮箱已注册，请直接登录',
      });
      return;
    }

    const newId = 'u_' + Date.now().toString(36);
    const newUser: MockUser = {
      id: newId,
      name: name.trim(),
      email: normalizedEmail,
      role: (role as MockUser['role']) || 'guest',
      password: String(password),
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);

    const token = genToken();
    sessions.set(token, { userId: newUser.id, createdAt: Date.now() });

    res.status(201).json({
      success: true,
      message: '注册成功',
      data: {
        token,
        user: maskUser(newUser),
        expiresIn: TOKEN_TTL_MS,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: '注册失败，服务器内部错误',
    });
  }
});

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body || {};

    if (!email || typeof email !== 'string') {
      res.status(400).json({
        success: false,
        message: '请输入邮箱',
      });
      return;
    }
    if (!password || typeof password !== 'string') {
      res.status(400).json({
        success: false,
        message: '请输入密码',
      });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = users.find((u) => u.email === normalizedEmail);

    if (!user) {
      res.status(401).json({
        success: false,
        message: '账号不存在',
      });
      return;
    }

    if (user.password !== String(password)) {
      res.status(401).json({
        success: false,
        message: '密码错误',
      });
      return;
    }

    const token = genToken();
    sessions.set(token, { userId: user.id, createdAt: Date.now() });

    res.status(200).json({
      success: true,
      message: '登录成功',
      data: {
        token,
        user: maskUser(user),
        expiresIn: TOKEN_TTL_MS,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: '登录失败，服务器内部错误',
    });
  }
});

router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  try {
    const token = parseToken(req);
    let cleared = false;
    if (token && sessions.has(token)) {
      sessions.delete(token);
      cleared = true;
    }

    res.status(200).json({
      success: true,
      message: cleared ? '登出成功，会话已清除' : '登出成功',
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: '登出失败，服务器内部错误',
    });
  }
});

export default router;
