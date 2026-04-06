import express from 'express';
import prisma from './lib/prisma.ts';

const app = express();
const port = Number(process.env.PORT) || 4000;

app.get('/health', (_req, res) => {
  res.send('ok');
});
 
app.get('/', async (req, res, next) => {
  try {
    const user = await prisma.user.findFirst({
      where: { email: 'annu@gamil.com' },
    });
    console.log('User:', user);
    res.send('Hello World');
  } catch (err) {
    next(err);
  }
});
app.post('/', async (req, res, next) => {
    try {
        const user = await prisma.user.create({
            data: {
                email: 'annu@gmail.com',
                name: 'Annu',
                role: 'admin',
            },
        });
        console.log('User:', user);
        res.send('User created');
    }
    catch (err) {
        next(err);
    }
});

app.listen(port, (err?: Error) => {
  if (err) {
    return;
  }
  console.log(`Server listening on http://127.0.0.1:${port}`);
});
