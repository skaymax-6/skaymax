import "dotenv/config";
import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { normalizeBdPhone } from "../../lib/phone";
import { accounts, db, getPool, users } from "./index";

async function seedAdminUser() {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const rawPhone = process.env.ADMIN_PHONE?.trim() ?? "01886-444620";
  const name = process.env.ADMIN_NAME?.trim() ?? "SkayMax Admin";
  const role = process.env.ADMIN_ROLE === "staff" ? "staff" : "admin";

  if (!email || !password || password.length < 8) {
    throw new Error(
      "Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in environment variables before running db:seed-admin."
    );
  }

  const phone = normalizeBdPhone(rawPhone);
  const passwordHash = await hashPassword(password);

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1);

    let userId: string;
    if (existing) {
      await tx
        .update(users)
        .set({
          email,
          emailVerified: true,
          phoneVerified: true,
          name,
          role,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing.id));
      userId = existing.id;
    } else {
      const [inserted] = await tx
        .insert(users)
        .values({
          phone,
          phoneVerified: true,
          email,
          emailVerified: true,
          name,
          role,
        })
        .returning({ id: users.id });
      userId = inserted.id;
    }

    const [existingAccount] = await tx
      .select()
      .from(accounts)
      .where(eq(accounts.userId, userId))
      .limit(1);

    if (existingAccount) {
      await tx
        .update(accounts)
        .set({
          accountId: userId,
          providerId: "credential",
          password: passwordHash,
          updatedAt: new Date(),
        })
        .where(eq(accounts.id, existingAccount.id));
    } else {
      await tx.insert(accounts).values({
        accountId: userId,
        providerId: "credential",
        userId,
        password: passwordHash,
      });
    }
  });

  console.info(`Seeded ${role} user (${email}, phone=${phone}).`);
}

seedAdminUser()
  .then(async () => {
    await getPool().end();
  })
  .catch(async (err) => {
    console.error("[SeedAdmin] Failed:", err);
    await getPool().end();
    process.exit(1);
  });
