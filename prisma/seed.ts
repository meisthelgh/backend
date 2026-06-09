import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import { Pool } from 'pg';

async function main() {
  const phone = process.env.ADMIN_SEED_PHONE?.trim();
  const password = process.env.ADMIN_SEED_PASSWORD;

  if (!phone || !password) {
    console.log(
      '[seed] 跳过管理员初始化：请设置 ADMIN_SEED_PHONE 与 ADMIN_SEED_PASSWORD',
    );
    return;
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    const existing = await pool.query<{ id: string }>(
      'SELECT id FROM admins WHERE phone = $1 LIMIT 1',
      [phone],
    );

    if (existing.rowCount) {
      console.log(
        `[seed] 管理员已存在 phone=${phone.slice(0, 3)}****${phone.slice(-4)}`,
      );
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const name = process.env.ADMIN_SEED_NAME?.trim() || '管理员';
    const id = randomUUID().replace(/-/g, '').slice(0, 25);

    await pool.query(
      `INSERT INTO admins (id, phone, "passwordHash", name, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, NOW(), NOW())`,
      [id, phone, passwordHash, name],
    );

    console.log(
      `[seed] 已创建管理员 id=${id} phone=${phone.slice(0, 3)}****${phone.slice(-4)}`,
    );
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('[seed] 失败', error);
  process.exit(1);
});
