import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import {
  accounts,
  addresses,
  categories,
  db,
  getPool,
  orderEvents,
  orderItems,
  orders,
  productImages,
  products,
  siteSettings,
  stockAlerts,
  users,
  variants,
} from "../src/server/db";

async function exportAllData() {
  const outPath = path.join(process.cwd(), "backups", "skaymax-snapshot.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const [
    catRows,
    prodRows,
    imgRows,
    varRows,
    cmsRows,
    userRows,
    accountRows,
    addressRows,
    orderRows,
    orderItemRows,
    orderEventRows,
    alertRows,
  ] = await Promise.all([
    db.select().from(categories),
    db.select().from(products),
    db.select().from(productImages),
    db.select().from(variants),
    db.select().from(siteSettings),
    db.select().from(users),
    db.select().from(accounts),
    db.select().from(addresses),
    db.select().from(orders),
    db.select().from(orderItems),
    db.select().from(orderEvents),
    db.select().from(stockAlerts),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    categories: catRows,
    products: prodRows,
    productImages: imgRows,
    variants: varRows,
    siteSettings: cmsRows,
    users: userRows,
    accounts: accountRows,
    addresses: addressRows,
    orders: orderRows,
    orderItems: orderItemRows,
    orderEvents: orderEventRows,
    stockAlerts: alertRows,
  };

  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");
  console.info(
    `Exported ${prodRows.length} products, ${varRows.length} variants, ${cmsRows.length} site settings, ${orderRows.length} orders -> ${outPath}`
  );
}

exportAllData()
  .then(async () => {
    await getPool().end();
  })
  .catch(async (err) => {
    console.error("[DB Export] Failed:", err);
    await getPool().end();
    process.exit(1);
  });
