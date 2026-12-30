declare global {
  namespace Express {
    interface Request {
      auth?: { id: string; email: string; role: string };
      authSession?: { id: string; csrfToken: string };
    }
  }
}

export {};
