import 'dotenv/config';
import mysql from 'mysql2/promise';
import { crearApp } from './src/app.js';

const db = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'riorutas',
  dateStrings: true,
  connectionLimit: 5,
});

const puerto = Number(process.env.PORT || 3001);
crearApp(db).listen(puerto, 'localhost', () => console.log(`CRUD http://localhost:${puerto}`));
